@customer @account @mock-only
Feature: Health records, notifications, reviews and account settings
  Customers follow their pets' health, read notifications, review visits and manage their account.

  Background:
    Given I am signed in as the customer

  Scenario: Health records show the clinical history written by the vet
    When I go to "/app/health-records"
    Then I should see the heading "Health records"
    And I should see the text "Routine check-up"

  Scenario: Notifications can be marked as read
    When I go to "/app/notifications"
    Then I should see the text "Appointment confirmed"
    When I click the button "Mark all read"
    Then the unread notifications counter should be 0

  Scenario: A customer reviews a completed visit
    When I go to "/app/reviews"
    And I leave a review of 5 stars saying "Great vaccine visit, thank you!"
    Then I should see the text "Great vaccine visit, thank you!"
    And I should see the text "Waiting for approval"

  Scenario: Editing the profile keeps the data in the backend
    When I go to "/app/profile"
    And I fill "First name" with "Mariana"
    And I click the button "Save changes"
    And I reload the page
    Then the field "First name" should have the value "Mariana"

  Scenario: Changing the password lets the customer sign in with the new one
    When I go to "/app/settings"
    And I change the password from "Passw0rd!" to "N3w-Passw0rd!"
    Then I should end up on "/sign-in"
    When I sign in with email "customer@convet.test" and password "N3w-Passw0rd!"
    Then I should end up on "/app"

  Scenario: A wrong current password is rejected
    When I go to "/app/settings"
    And I change the password from "Not-the-one1" to "N3w-Passw0rd!"
    Then I should see the text "Change password"
    And I should be on "/app/settings"

  Scenario: Settings page shows the account sections
    When I go to "/app/settings"
    Then I should see the heading "Sign-in & security"
    And I should see the heading "Notifications"
    And I should see the heading "Privacy & data"
