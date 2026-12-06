require "test_helper"

class LayoutTest < ActionDispatch::IntegrationTest
  test "signed-in page renders sidebar and top bar" do
    sign_in_as users(:one)
    get root_path
    assert_select "aside#sidebar"
    assert_select "header#topbar button[aria-controls=sidebar][aria-expanded=false]"
    assert_select "aside#sidebar p", "Signed in as one@example.com"
    assert_select "aside#sidebar button", "Sign out"
    assert_select "aside#sidebar button[data-controller=theme][data-action='theme#toggle']"
    assert_select "main", 1
  end

  test "signed-out page uses auth card without sidebar" do
    get new_session_path
    assert_select "#sidebar", 0
    assert_select "#topbar", 0
    assert_select "div#auth-card"
    assert_select "main", 1
  end
end
