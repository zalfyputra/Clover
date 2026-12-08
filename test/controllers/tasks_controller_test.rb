require "test_helper"

class TasksControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = users(:one)
    @project = projects(:one)
    @sprint = Sprint.create!(user: @user, project: @project, name: "Sprint 1",
                             start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    @task = Task.create!(user: @user, sprint: @sprint, title: "Task 1")
    sign_in_as @user
  end

  def other_users_task
    sprint = Sprint.create!(user: users(:two), project: projects(:two), name: "Other",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    Task.create!(user: users(:two), sprint: sprint, title: "Theirs")
  end

  test "create with HTML redirects to the project" do
    assert_difference -> { @user.tasks.count } do
      post sprint_tasks_path(@sprint), params: { task: { title: "Task 2", story_points: "3" } }
    end
    assert_redirected_to project_path(@project)
    assert_equal @sprint, @user.tasks.last.sprint
  end

  test "create with Turbo Stream resets the form" do
    post sprint_tasks_path(@sprint), params: { task: { title: "Task 2" } }, as: :turbo_stream
    assert_response :success
    assert_match %(action="replace" target="new_task_form_sprint_#{@sprint.id}"), response.body
  end

  test "create with blank title re-renders with error" do
    assert_no_difference -> { Task.count } do
      post sprint_tasks_path(@sprint), params: { task: { title: "" } }
    end
    assert_response :unprocessable_entity
    assert_match "Title can&#39;t be blank", response.body
  end

  test "create with blank title via Turbo Stream replaces the form with the error" do
    post sprint_tasks_path(@sprint), params: { task: { title: "" } }, as: :turbo_stream
    assert_response :unprocessable_entity
    assert_match %(target="new_task_form_sprint_#{@sprint.id}"), response.body
    assert_match "Title can&#39;t be blank", response.body
  end

  test "create in another user's sprint returns 404" do
    sprint = other_users_task.sprint
    assert_no_difference -> { Task.count } do
      post sprint_tasks_path(sprint), params: { task: { title: "Sneaky" } }
    end
    assert_response :not_found
  end

  test "update own task" do
    patch task_path(@task), params: { task: { title: "Renamed", status: "done" } }
    assert_redirected_to project_path(@project)
    assert_equal %w[Renamed done], [ @task.reload.title, @task.status ]
  end

  test "update with Turbo Stream replaces the task" do
    patch task_path(@task), params: { task: { title: "Renamed" } }, as: :turbo_stream
    assert_response :success
    assert_match %(action="replace" target="#{dom_id(@task)}"), response.body
  end

  test "update with blank title re-renders with error" do
    patch task_path(@task), params: { task: { title: "" } }
    assert_response :unprocessable_entity
    assert_match "Title can&#39;t be blank", response.body
    assert_equal "Task 1", @task.reload.title
  end

  test "update another user's task returns 404" do
    task = other_users_task
    patch task_path(task), params: { task: { title: "Hacked" } }
    assert_response :not_found
    assert_equal "Theirs", task.reload.title
  end

  test "destroy own task" do
    assert_difference -> { Task.count }, -1 do
      delete task_path(@task)
    end
    assert_redirected_to project_path(@project)
  end

  test "destroy another user's task returns 404" do
    task = other_users_task
    assert_no_difference -> { Task.count } do
      delete task_path(task)
    end
    assert_response :not_found
  end

  test "task card keeps drag hooks and shows status text and points" do
    @task.update!(status: "in_progress", story_points: 2.5, priority: "high", due_date: Date.parse("2026-12-15"))
    get project_path(@project)
    assert_select "li##{dom_id(@task)}[data-task-id='#{@task.id}'][data-move-url='#{move_task_path(@task)}']" do
      assert_select "span", text: "in progress"
      assert_select "span", text: /2\.5 pts/
      assert_select "span", text: /Dec 15/
      # Priority is visible text, not colour alone (WCAG 1.4.1).
      assert_select "span:not(.sr-only)", text: "Priority: High" do
        assert_select "span.bg-red-500[aria-hidden='true']"
      end
      assert_select "details > summary", text: "Edit"
      assert_select "details form##{dom_id(@task, :form)}"
    end
  end

  test "cancelled task title is struck through" do
    @task.update!(status: "cancelled")
    get project_path(@project)
    assert_select "li##{dom_id(@task)} [class~='line-through'][class~='text-gray-500']", text: "Task 1"
    # Two text colours clash in the built CSS, so the muted one must be the only one.
    assert_select "li##{dom_id(@task)} [class~='line-through'][class~='text-gray-900']", count: 0
  end

  test "long task title is clamped" do
    @task.update!(title: "x" * 500)
    get project_path(@project)
    assert_select "li##{dom_id(@task)} [class~='line-clamp-2']", text: "x" * 500
  end

  test "new task form stays a single input" do
    get project_path(@project)
    assert_select "form##{dom_id(@sprint, :new_task_form)}" do
      assert_select "input[type=text]", 1
      assert_select "input[type=submit][value='Add task']"
    end
  end

  test "move to a sprint in the same project" do
    target = Sprint.create!(user: @user, project: @project, name: "Sprint 2",
                            start_date: Date.parse("2026-12-21"), end_date: Date.parse("2026-12-31"))
    patch move_task_path(@task), params: { sprint_id: target.id }, as: :json
    assert_response :ok
    assert_equal target.id, @task.reload.sprint_id
  end

  test "move to another user's sprint returns 404" do
    target = other_users_task.sprint
    patch move_task_path(@task), params: { sprint_id: target.id }, as: :json
    assert_response :not_found
    assert_equal @sprint.id, @task.reload.sprint_id
  end

  test "move to a sprint in another of the user's projects returns 422" do
    project = Project.create!(user: @user, name: "Other project")
    target = Sprint.create!(user: @user, project: project, name: "Elsewhere",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    patch move_task_path(@task), params: { sprint_id: target.id }, as: :json
    assert_response :unprocessable_entity
    assert_equal @sprint.id, @task.reload.sprint_id
  end
end
