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
