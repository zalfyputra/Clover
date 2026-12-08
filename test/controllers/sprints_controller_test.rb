require "test_helper"

class SprintsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = users(:one)
    @project = projects(:one)
    sign_in_as @user
  end

  def create_sprint(project: @project, user: @user, start_date: "2026-12-10", end_date: "2026-12-20")
    Sprint.create!(user: user, project: project, name: "Sprint 1",
                   start_date: Date.parse(start_date), end_date: Date.parse(end_date))
  end

  def sprint_params(**overrides)
    { sprint: { name: "Sprint 2", start_date: "2026-12-21", end_date: "2026-12-31" }.merge(overrides) }
  end

  test "create with HTML redirects to the project" do
    assert_difference -> { @user.sprints.count } do
      post project_sprints_path(@project), params: sprint_params
    end
    assert_redirected_to project_path(@project)
    assert_equal @project, @user.sprints.last.project
  end

  test "create with Turbo Stream resets the form" do
    post project_sprints_path(@project), params: sprint_params, as: :turbo_stream
    assert_response :success
    assert_match %(action="replace" target="new_sprint_form_project_#{@project.id}"), response.body
  end

  test "create with overlapping dates re-renders with the overlap error" do
    create_sprint
    assert_no_difference -> { Sprint.count } do
      post project_sprints_path(@project), params: sprint_params(start_date: "2026-12-15", end_date: "2026-12-25")
    end
    assert_response :unprocessable_entity
    assert_match "Dates overlap another sprint in this project", response.body
  end

  test "create with overlapping dates via Turbo Stream replaces the form with the error" do
    create_sprint
    post project_sprints_path(@project), params: sprint_params(start_date: "2026-12-15"), as: :turbo_stream
    assert_response :unprocessable_entity
    assert_match %(target="new_sprint_form_project_#{@project.id}"), response.body
    assert_match "Dates overlap another sprint in this project", response.body
  end

  test "create with empty date string re-renders with error" do
    assert_no_difference -> { Sprint.count } do
      post project_sprints_path(@project), params: sprint_params(start_date: "")
    end
    assert_response :unprocessable_entity
    assert_match "Start date can&#39;t be blank", response.body
  end

  test "create in another user's project returns 404" do
    assert_no_difference -> { Sprint.count } do
      post project_sprints_path(projects(:two)), params: sprint_params
    end
    assert_response :not_found
  end

  test "update own sprint" do
    sprint = create_sprint
    patch sprint_path(sprint), params: { sprint: { name: "Renamed" } }
    assert_redirected_to project_path(@project)
    assert_equal "Renamed", sprint.reload.name
  end

  test "update with Turbo Stream replaces the sprint" do
    sprint = create_sprint
    patch sprint_path(sprint), params: { sprint: { name: "Renamed" } }, as: :turbo_stream
    assert_response :success
    assert_match %(action="replace" target="#{dom_id(sprint)}"), response.body
  end

  test "update with empty end date re-renders with error" do
    sprint = create_sprint
    patch sprint_path(sprint), params: { sprint: { end_date: "" } }
    assert_response :unprocessable_entity
    assert_match "End date can&#39;t be blank", response.body
    assert_equal Date.parse("2026-12-20"), sprint.reload.end_date
  end

  test "create with malformed date re-renders with error, not 500" do
    assert_no_difference -> { Sprint.count } do
      post project_sprints_path(@project), params: { sprint: { name: "Bad", start_date: "2026-02-30", end_date: "2026-03-05" } }
    end
    assert_response :unprocessable_entity
    assert_match "Start date can&#39;t be blank", response.body
  end

  test "update another user's sprint returns 404" do
    sprint = create_sprint(project: projects(:two), user: users(:two))
    patch sprint_path(sprint), params: { sprint: { name: "Hacked" } }
    assert_response :not_found
    assert_equal "Sprint 1", sprint.reload.name
  end

  test "destroy own empty sprint" do
    sprint = create_sprint
    assert_difference -> { Sprint.count }, -1 do
      delete sprint_path(sprint)
    end
    assert_redirected_to project_path(@project)
  end

  test "destroy with tasks is blocked with an alert" do
    sprint = create_sprint
    Task.create!(user: @user, sprint: sprint, title: "Task 1")
    assert_no_difference -> { Sprint.count } do
      delete sprint_path(sprint)
    end
    assert_redirected_to project_path(@project)
    assert_match "Cannot delete record because dependent tasks exist", flash[:alert]

    follow_redirect!
    assert_select "[data-controller='toast'][role='alert']", text: /Cannot delete record because dependent tasks exist/
    # Shown once, as a toast, not also inline on the page.
    assert_select "[role='alert']", 1
  end

  test "destroy another user's sprint returns 404" do
    sprint = create_sprint(project: projects(:two), user: users(:two))
    assert_no_difference -> { Sprint.count } do
      delete sprint_path(sprint)
    end
    assert_response :not_found
  end

  test "overlap that slips past validation returns 422, not 500" do
    create_sprint
    original = Sprint.instance_method(:overlaps?)
    Sprint.define_method(:overlaps?) { false }
    assert_no_difference -> { Sprint.count } do
      post project_sprints_path(@project), params: { sprint: { name: "Race", start_date: "2026-12-15", end_date: "2026-12-25" } }
    end
    assert_response :unprocessable_entity
    assert_match "Dates overlap another sprint in this project", response.body
  ensure
    Sprint.define_method(:overlaps?, original)
  end

  test "blocked destroy over Turbo Stream sets an alert" do
    sprint = create_sprint
    Task.create!(user: @user, sprint: sprint, title: "Task 1")
    assert_no_difference -> { Sprint.count } do
      delete sprint_path(sprint), as: :turbo_stream
    end
    assert_response :see_other
    assert_match "Cannot delete record because dependent tasks exist", flash[:alert]
  end
end
