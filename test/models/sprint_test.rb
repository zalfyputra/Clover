require "test_helper"

class SprintTest < ActiveSupport::TestCase
  def build_sprint(start_date, end_date, project: projects(:one))
    Sprint.new(user: project.user, project: project, name: "Sprint",
               start_date: Date.parse(start_date), end_date: Date.parse(end_date))
  end

  test "end before start is invalid" do
    sprint = build_sprint("2026-12-10", "2026-12-09")
    assert_not sprint.valid?
    assert_includes sprint.errors[:end_date], "must be on or after the start date"
  end

  test "single-day sprint is valid" do
    assert build_sprint("2026-12-10", "2026-12-10").valid?
  end

  test "sprint ending on another's start date in the same project is invalid" do
    build_sprint("2026-12-10", "2026-12-20").save!
    sprint = build_sprint("2026-12-01", "2026-12-10")
    assert sprint.overlaps?
    assert_not sprint.valid?
    assert_includes sprint.errors[:base], "Dates overlap another sprint in this project"
  end

  test "overlapping sprint in a different project is valid" do
    build_sprint("2026-12-10", "2026-12-20").save!
    assert build_sprint("2026-12-10", "2026-12-20", project: projects(:two)).valid?
  end

  test "updating a sprint does not overlap itself" do
    sprint = build_sprint("2026-12-10", "2026-12-20")
    sprint.save!
    sprint.end_date = Date.parse("2026-12-21")
    assert sprint.valid?
  end

  test "database rejects overlap when validations are skipped" do
    build_sprint("2026-12-10", "2026-12-20").save!
    error = assert_raises(ActiveRecord::ExclusionViolation) do
      build_sprint("2026-12-15", "2026-12-25").save(validate: false)
    end
    assert_includes error.message, "sprints_no_overlap"
  end
end
