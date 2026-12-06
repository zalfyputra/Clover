require "test_helper"

class ProjectTest < ActiveSupport::TestCase
  test "valid with user and name" do
    assert users(:one).projects.new(name: "Alpha").valid?
  end

  test "requires name" do
    project = users(:one).projects.new(name: "   ")
    assert_not project.valid?
    assert project.errors.added?(:name, :blank)
  end

  test "trims name" do
    assert_equal "Alpha", Project.new(name: "  Alpha  ").name
  end

  test "name max 200 chars" do
    assert users(:one).projects.new(name: "a" * 200).valid?
    project = users(:one).projects.new(name: "a" * 201)
    assert_not project.valid?
    assert project.errors.added?(:name, :too_long, count: 200)
  end

  test "requires user" do
    project = Project.new(name: "Alpha")
    assert_not project.valid?
    assert project.errors.added?(:user, :blank)
  end

  test "user with projects cannot be destroyed" do
    assert_not users(:one).destroy
  end

  test "task_counts is [0, 0] with no tasks" do
    assert_equal [ 0, 0 ], projects(:one).task_counts
  end

  test "task_counts counts done and total across sprints, only for this project" do
    user = users(:one)
    sprint = Sprint.create!(user: user, project: projects(:one), name: "S1",
                            start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    Task.create!(user: user, sprint: sprint, title: "A", status: "done")
    Task.create!(user: user, sprint: sprint, title: "B")
    other = user.projects.create!(name: "Other")
    other_sprint = Sprint.create!(user: user, project: other, name: "S2",
                                  start_date: Date.parse("2026-12-10"), end_date: Date.parse("2026-12-20"))
    Task.create!(user: user, sprint: other_sprint, title: "C", status: "done")

    assert_equal [ 1, 2 ], projects(:one).task_counts
    assert_equal [ 1, 1 ], other.task_counts
  end
end
