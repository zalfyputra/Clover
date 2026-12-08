require "test_helper"

class SharedFlashViewTest < ActionView::TestCase
  test "alert and notice render as toasts with roles" do
    controller.flash[:alert] = "Broke"
    controller.flash[:notice] = "Saved"
    render partial: "shared/flash"

    assert_select "[data-controller='toast'][role='alert']", text: /Broke/
    assert_select "[data-controller='toast'][role='status']", text: /Saved/
    assert_select "[data-controller='toast'] button[aria-label='Dismiss'][data-action='toast#dismiss']", 2
  end

  test "flash text is escaped" do
    controller.flash[:alert] = "<b>x</b>"
    render partial: "shared/flash"

    assert_includes rendered, "&lt;b&gt;x&lt;/b&gt;"
    assert_not_includes rendered, "<b>x</b>"
  end

  test "renders nothing without flash" do
    render partial: "shared/flash"
    assert_select "[data-controller='toast']", 0
  end
end
