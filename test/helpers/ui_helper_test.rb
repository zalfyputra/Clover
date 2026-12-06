require "test_helper"

class UiHelperTest < ActionView::TestCase
  test "primary button uses the indigo accent" do
    assert_includes button_classes(:primary), "bg-indigo-600"
    assert_equal button_classes(:primary), button_classes
  end

  test "danger button is red" do
    assert_includes button_classes(:danger), "bg-red-600"
  end

  test "each status has distinct pill classes" do
    pills = Task::STATUSES.map { |status| status_pill_classes(status) }
    assert_equal Task::STATUSES.size, pills.uniq.size
  end

  test "unknown status falls back to todo pill" do
    assert_equal status_pill_classes("todo"), status_pill_classes("bogus")
  end

  test "icon partial renders an aria-hidden svg" do
    render "shared/icon", name: :plus
    assert_select "svg[aria-hidden=true]"
  end

  test "unknown icon renders nothing" do
    assert_equal "", render("shared/icon", name: :bogus).strip
  end
end
