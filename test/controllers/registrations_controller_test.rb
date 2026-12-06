require "test_helper"

class RegistrationsControllerTest < ActionDispatch::IntegrationTest
  test "new" do
    get new_registration_path
    assert_response :success
  end

  test "create signs up, starts a session and redirects to root" do
    assert_difference "User.count" do
      post registration_path, params: { user: { email_address: "new@example.com", password: "secret123", password_confirmation: "secret123" } }
    end

    assert_redirected_to root_path
    assert cookies[:session_id]
    follow_redirect!
    assert_select "p", "Signed in as new@example.com"
  end

  test "create rejects mismatched confirmation" do
    assert_no_difference "User.count" do
      post registration_path, params: { user: { email_address: "new@example.com", password: "secret123", password_confirmation: "other" } }
    end
    assert_response :unprocessable_entity
    assert_select "div", /Password confirmation doesn't match/
  end

  test "create rejects taken email" do
    assert_no_difference "User.count" do
      post registration_path, params: { user: { email_address: "ONE@example.com", password: "secret123", password_confirmation: "secret123" } }
    end
    assert_response :unprocessable_entity
    assert_select "div", /Email address has already been taken/
  end

  test "signed-in user is redirected away from sign-up" do
    sign_in_as(User.take)

    assert_no_difference "User.count" do
      post registration_path, params: { user: { email_address: "extra@example.com", password: "secret123", password_confirmation: "secret123" } }
    end
    assert_redirected_to root_path
  end
end
