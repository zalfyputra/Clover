require "test_helper"
require "turbo/broadcastable/test_helper"

class BroadcastTest < ActiveSupport::TestCase
  include ActiveJob::TestHelper
  include Turbo::Broadcastable::TestHelper

  setup do
    @project = projects(:one)
    @user = @project.user
    @project_stream = "project_#{@project.id}"
    @user_stream = "user_#{@user.id}_projects"
  end

  def create_sprint
    Sprint.create!(user: @user, project: @project, name: "Sprint",
                   start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
  end

  def create_task(sprint)
    Task.create!(user: @user, sprint: sprint, title: "Task")
  end

  test "project create broadcasts to the user stream" do
    assert_turbo_stream_broadcasts(@user_stream, count: 1) do
      perform_enqueued_jobs { Project.create!(user: @user, name: "Live") }
    end
  end

  test "sprint create broadcasts to the project stream" do
    assert_turbo_stream_broadcasts(@project_stream, count: 1) do
      perform_enqueued_jobs { create_sprint }
    end
  end

  test "sprint destroy broadcasts to the project stream" do
    sprint = create_sprint
    assert_turbo_stream_broadcasts(@project_stream, count: 1) do
      perform_enqueued_jobs { sprint.destroy! }
    end
  end

  test "task create broadcasts to the project stream" do
    sprint = create_sprint
    assert_turbo_stream_broadcasts(@project_stream, count: 1) do
      perform_enqueued_jobs { create_task(sprint) }
    end
  end

  test "task update broadcasts to the project stream" do
    task = create_task(create_sprint)
    assert_turbo_stream_broadcasts(@project_stream, count: 1) do
      perform_enqueued_jobs { task.update!(title: "Renamed") }
    end
  end

  test "task broadcasts go to the project stream, not the user stream" do
    sprint = create_sprint
    assert_no_turbo_stream_broadcasts(@user_stream) do
      perform_enqueued_jobs { create_task(sprint) }
    end
  end

  # The views must contain these ids; ProjectsControllerTest checks that side.
  test "inserts target the sprints list and each sprint's task list" do
    sprint = nil
    sprint_streams = capture_turbo_stream_broadcasts(@project_stream) do
      perform_enqueued_jobs { sprint = create_sprint }
    end
    task_streams = capture_turbo_stream_broadcasts(@project_stream) do
      perform_enqueued_jobs { create_task(sprint) }
    end
    project_streams = capture_turbo_stream_broadcasts(@user_stream) do
      perform_enqueued_jobs { Project.create!(user: @user, name: "Live") }
    end

    assert_equal [ %w[replace sprints] ], sprint_streams.map { |s| [ s["action"], s["target"] ] }
    assert_equal [ [ "append", "tasks_sprint_#{sprint.id}" ] ], task_streams.map { |s| [ s["action"], s["target"] ] }
    assert_equal [ %w[append projects] ], project_streams.map { |s| [ s["action"], s["target"] ] }
  end

  test "moving a task to another sprint removes it from the old list and appends to the new" do
    old_sprint = create_sprint
    new_sprint = Sprint.create!(user: @user, project: @project, name: "Next",
                                start_date: Date.parse("2026-12-21"), end_date: Date.parse("2026-12-31"))
    task = create_task(old_sprint)
    streams = capture_turbo_stream_broadcasts(@project_stream) do
      perform_enqueued_jobs { task.update!(sprint: new_sprint) }
    end
    assert_equal [ [ "remove", "task_#{task.id}" ], [ "append", "tasks_sprint_#{new_sprint.id}" ] ],
                 streams.map { |s| [ s["action"], s["target"] ] }
  end
end
