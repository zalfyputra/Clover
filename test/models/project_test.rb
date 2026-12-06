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
end
