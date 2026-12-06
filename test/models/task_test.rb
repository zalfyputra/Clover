require "test_helper"

class TaskTest < ActiveSupport::TestCase
  def create_sprint(project: projects(:one))
    Sprint.create!(user: project.user, project: project, name: "Sprint",
                   start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
  end

  def build_task(sprint = create_sprint, **attrs)
    Task.new(user: sprint.user, sprint: sprint, title: "Task", **attrs)
  end

  test "valid with defaults" do
    task = build_task
    assert task.valid?
    assert_equal "todo", task.status
    assert_equal 0, task.story_points
    assert_equal [], task.assignees
    assert_equal [], task.tags
  end

  test "database rejects null assignees" do
    task = build_task
    task.save!
    assert_raises(ActiveRecord::NotNullViolation) { task.update_column(:assignees, nil) }
  end

  test "database rejects null tags" do
    task = build_task
    task.save!
    assert_raises(ActiveRecord::NotNullViolation) { task.update_column(:tags, nil) }
  end

  test "requires title" do
    task = build_task(title: "")
    assert_not task.valid?
    assert task.errors.added?(:title, :blank)
  end

  test "title max 500 chars" do
    sprint = create_sprint
    assert build_task(sprint, title: "a" * 500).valid?
    task = build_task(sprint, title: "a" * 501)
    assert_not task.valid?
    assert task.errors.added?(:title, :too_long, count: 500)
  end

  test "status must be one of the four values" do
    sprint = create_sprint
    %w[todo in_progress done cancelled].each do |status|
      assert build_task(sprint, status: status).valid?, status
    end
    task = build_task(sprint, status: "blocked")
    assert_not task.valid?
    assert task.errors.added?(:status, :inclusion, value: "blocked")
  end

  test "story points must be 0 to 999.9" do
    sprint = create_sprint
    assert build_task(sprint, story_points: 0).valid?
    assert build_task(sprint, story_points: 999.9).valid?
    assert_not build_task(sprint, story_points: -0.5).valid?
    assert_not build_task(sprint, story_points: 1000).valid?
  end

  test "sprint with tasks cannot be destroyed" do
    sprint = create_sprint
    build_task(sprint).save!
    assert_not sprint.destroy
    assert Sprint.exists?(sprint.id)
  end

  test "database rejects deleting a sprint with tasks" do
    sprint = create_sprint
    build_task(sprint).save!
    assert_raises(ActiveRecord::InvalidForeignKey) { sprint.delete }
  end

  test "project with sprints cannot be destroyed" do
    project = projects(:one)
    create_sprint(project: project)
    assert_not project.destroy
    assert Project.exists?(project.id)
  end

  test "empty sprint and project can be destroyed" do
    project = projects(:one)
    sprint = create_sprint(project: project)
    assert sprint.destroy
    assert project.destroy
  end
end
