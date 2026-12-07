require "test_helper"

class ProjectsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = users(:one)
    sign_in_as @user
  end

  test "root lists only own projects" do
    get root_path
    assert_response :success
    assert_match projects(:one).name, response.body
    assert_no_match projects(:two).name, response.body
  end

  test "requires authentication" do
    sign_out
    get projects_path
    assert_redirected_to new_session_path
  end

  test "show own project" do
    get project_path(projects(:one))
    assert_response :success
  end

  test "index subscribes to the user stream and has the projects target" do
    get root_path
    assert_response :success
    assert_select "turbo-cable-stream-source", 1
    assert_select "ul#projects li##{dom_id(projects(:one))}"
  end

  test "show subscribes to the project stream and has the sprint and task targets" do
    project = projects(:one)
    sprint = Sprint.create!(user: @user, project: project, name: "Sprint 1",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    task = Task.create!(user: @user, sprint: sprint, title: "Task 1")

    get project_path(project)
    assert_response :success
    assert_select "turbo-cable-stream-source", 1
    assert_select "ul#sprints li##{dom_id(sprint)} h3", text: "Sprint 1"
    assert_select "ul#sprints li##{dom_id(sprint)} ul##{dom_id(sprint, :tasks)} li##{dom_id(task)} > strong", text: "Task 1"
  end

  test "show renders each sprint as a fixed-width column" do
    sprint = Sprint.create!(user: @user, project: projects(:one), name: "Sprint 1",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    Task.create!(user: @user, sprint: sprint, title: "Task 1")

    get project_path(projects(:one))
    assert_response :success
    assert_select "ul#sprints > li##{dom_id(sprint)}.w-70.shrink-0" do
      assert_select "h3", text: "Sprint 1"
      assert_select "p", text: "Dec 10 – Dec 20, 2026"
      assert_select "ul##{dom_id(sprint, :tasks)}[data-controller=sortable][data-sortable-sprint-id-value='#{sprint.id}']"
      assert_select "form##{dom_id(sprint, :new_task_form)}"
    end
  end

  test "show marks an empty sprint with No tasks" do
    Sprint.create!(user: @user, project: projects(:one), name: "Empty",
                   start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))

    get project_path(projects(:one))
    assert_response :success
    # The line is always rendered; CSS hides it once the list has a task, so assert the hook.
    assert_select "ul#sprints li" do
      assert_select "ul.peer##{dom_id(Sprint.last, :tasks)} + p[class~='peer-has-[li]:hidden']", text: "No tasks"
    end
  end

  test "show counts tasks per sprint with a CSS counter" do
    sprint = Sprint.create!(user: @user, project: projects(:one), name: "Sprint 1",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))

    get project_path(projects(:one))
    assert_response :success
    assert_select "li##{dom_id(sprint)}[class~='[counter-reset:tasks]']" do
      assert_select "ul##{dom_id(sprint, :tasks)}[class~='[&>li]:[counter-increment:tasks]']"
      assert_select "span[class~='after:content-[counter(tasks)]']", text: /Tasks:/
    end
  end

  test "show renders a 200-character sprint name truncated" do
    Sprint.create!(user: @user, project: projects(:one), name: "s" * 200,
                   start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))

    get project_path(projects(:one))
    assert_response :success
    assert_select "ul#sprints h3.truncate", text: "s" * 200
  end

  test "show has a new sprint column outside the live sprint list" do
    get project_path(projects(:one))
    assert_response :success
    assert_select "ul#sprints form#new_sprint_form_project_#{projects(:one).id}", 0
    assert_select "form#new_sprint_form_project_#{projects(:one).id} input[type=submit][value='Create sprint']"
  end

  test "show another user's project returns 404" do
    get project_path(projects(:two))
    assert_response :not_found
  end

  test "create with Turbo Stream" do
    assert_difference -> { @user.projects.count } do
      post projects_path, params: { project: { name: " Charlie " } }, as: :turbo_stream
    end
    assert_response :success
    assert_equal "Charlie", @user.projects.last.name
    assert_match %(action="append" target="projects"), response.body
    assert_match %(action="replace" target="form_project">), response.body
  end

  test "create with HTML redirects" do
    post projects_path, params: { project: { name: "Charlie" } }
    assert_redirected_to project_path(@user.projects.last)
  end

  test "create with blank name re-renders with error" do
    assert_no_difference -> { Project.count } do
      post projects_path, params: { project: { name: "  " } }
    end
    assert_response :unprocessable_entity
    assert_match "Name can&#39;t be blank", response.body
  end

  test "create with blank name via Turbo Stream replaces form with error" do
    post projects_path, params: { project: { name: "" } }, as: :turbo_stream
    assert_response :unprocessable_entity
    assert_match %(action="replace" target="form_project">), response.body
    assert_match "Name can&#39;t be blank", response.body
  end

  test "update own project with Turbo Stream" do
    patch project_path(projects(:one)), params: { project: { name: "Renamed" } }, as: :turbo_stream
    assert_response :success
    assert_equal "Renamed", projects(:one).reload.name
    assert_match %(target="name_project_#{projects(:one).id}"), response.body
  end

  test "update Turbo Stream escapes name" do
    patch project_path(projects(:one)), params: { project: { name: "<b>x</b>" } }, as: :turbo_stream
    assert_no_match "<b>x</b>", response.body
    assert_match "&lt;b&gt;x&lt;/b&gt;", response.body
  end

  test "update with blank name re-renders show with error" do
    patch project_path(projects(:one)), params: { project: { name: "" } }
    assert_response :unprocessable_entity
    assert_match "Name can&#39;t be blank", response.body
  end

  test "update another user's project returns 404" do
    patch project_path(projects(:two)), params: { project: { name: "Hacked" } }
    assert_response :not_found
    assert_equal "Bravo", projects(:two).reload.name
  end

  test "destroy own project" do
    assert_difference -> { Project.count }, -1 do
      delete project_path(projects(:one))
    end
    assert_response :see_other
    assert_redirected_to projects_path
  end

  test "destroy another user's project returns 404" do
    assert_no_difference -> { Project.count } do
      delete project_path(projects(:two))
    end
    assert_response :not_found
  end

  test "index shows task progress per project" do
    sprint = Sprint.create!(user: @user, project: projects(:one), name: "S1",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    Task.create!(user: @user, sprint: sprint, title: "A", status: "done")
    Task.create!(user: @user, sprint: sprint, title: "B")

    get root_path
    assert_response :success
    assert_select "li##{dom_id(projects(:one))}", text: /1 sprint\b/
    assert_select "li##{dom_id(projects(:one))}", text: /1 of 2 done/
    assert_select "li##{dom_id(projects(:one))} [role=progressbar][aria-valuenow='50'][style='width: 50%']"
  end

  test "index shows 0 of 0 done for an empty project" do
    get root_path
    assert_response :success
    assert_select "li##{dom_id(projects(:one))}", text: /0 of 0 done/
    assert_select "li##{dom_id(projects(:one))} [role=progressbar][aria-valuenow='0'][style='width: 0%']"
  end

  test "index renders a 200-character name truncated" do
    projects(:one).update!(name: "a" * 200)
    get root_path
    assert_response :success
    assert_select "a##{dom_id(projects(:one), :name)}.truncate", text: "a" * 200
  end

  test "index shows empty state with no projects" do
    sign_in_as users(:two)
    projects(:two).destroy!
    get root_path
    assert_response :success
    assert_match "Create your first project.", response.body
    assert_select "ul#projects li", 0
    assert_select "form#form_project"
  end

  test "index hides empty state when projects exist" do
    get root_path
    assert_no_match "Create your first project.", response.body
    assert_select "form#form_project input[type=submit][value='Create project']"
  end
end
