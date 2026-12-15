@auth @signup
Feature: Create an account
  New customers register with their name, email, mobile and a strong password.

  Scenario: Empty form shows every required field
    Given I open "/sign-up"
    When I click the button "Create account"
    Then I should see the text "Enter your first name."
    And I should see the text "Enter your last name."
    And I should see the text "Enter an email like name@example.com."
    And I should see the text "Accept the Terms and Privacy Policy to continue."

  Scenario: Password rules and confirmation are checked
    Given I open "/sign-up"
    When I fill the sign-up form with a new email and password "weak" confirmed as "different"
    And I click the button "Create account"
    Then I should see the text "Use at least 6 characters, including an uppercase letter and a number or symbol."
    And I should see the text "Passwords do not match."

  Scenario: The terms and privacy links open the legal pages
    Given I open "/sign-up"
    When I click the link "Terms"
    Then I should end up on "/terms"

  @mock-only
  Scenario: A new customer registers and then signs in
    Given I open "/sign-up"
    When I fill the sign-up form with a new email and password "Passw0rd!" confirmed as "Passw0rd!"
    And I tick "I accept the"
    And I click the button "Create account"
    Then I should end up on "/sign-in"
    When I sign in with the new account
    Then I should end up on "/app"
    And I should see the text "Add a pet"

  @mock-only
  Scenario: An email that is already registered is rejected
    Given I open "/sign-up"
    When I fill the sign-up form with email "customer@convet.test" and password "Passw0rd!"
    And I tick "I accept the"
    And I click the button "Create account"
    Then I should see the text "This email is already registered"
    And I should be on "/sign-up"

  Scenario: The sign-up page links back to sign in
    Given I open "/sign-up"
    When I click the link "Sign in"
    Then I should end up on "/sign-in"
