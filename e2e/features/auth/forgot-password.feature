@auth @password
Feature: Forgot password
  Customers who forgot their password ask for a reset link.

  Scenario: The form asks for a valid email
    Given I open "/forgot-password"
    When I click the button "Send reset link"
    Then I should see the text "Enter"

  Scenario: Requesting a link shows a confirmation
    Given I open "/forgot-password"
    When I fill "Email" with "customer@convet.test"
    And I click the button "Send reset link"
    Then I should see the text "Check your inbox"

  Scenario: Sign-in links to the password reset
    Given I open "/sign-in"
    When I click the link "Forgot password?"
    Then I should end up on "/forgot-password"
