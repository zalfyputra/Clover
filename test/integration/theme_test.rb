require "test_helper"

class ThemeTest < ActionDispatch::IntegrationTest
  test "dark is the default when no theme cookie" do
    get new_session_path
    assert_select "html.dark"
  end

  test "light cookie renders light" do
    cookies[:theme] = "light"
    get new_session_path
    assert_select "html:not(.dark)"
  end

  test "tampered theme cookie falls back to dark" do
    cookies[:theme] = %(<script>alert(1)</script>)
    get new_session_path
    assert_select "html.dark"
    assert_no_match "<script>alert(1)</script>", response.body
  end

  test "page links the tailwind stylesheet" do
    get new_session_path
    assert_select %(link[href*="tailwind"])
  end
end
