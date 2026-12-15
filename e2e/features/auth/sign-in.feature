@auth
Feature: Sign in and sign out
  People sign in with their email and password and land in the area of their role.

  @needs-login
  Scenario: A customer signs in and lands on the customer app
    Given I open "/sign-in"
    When I sign in with the credentials of the customer
    Then I should end up on "/app"
    And I should see the heading "Your pets"

  @needs-login
  Scenario: A veterinarian signs in and lands on the staff area
    Given I open "/sign-in"
    When I sign in with the credentials of the vet
    Then I should end up on "/staff"

  @needs-login
  Scenario: An administrator signs in and lands on the admin area
    Given I open "/sign-in"
    When I sign in with the credentials of the admin
    Then I should end up on "/admin"

  Scenario: Wrong password shows an error and keeps the user on the page
    Given I open "/sign-in"
    When I sign in with email "customer@convet.test" and password "Wrong-pass1"
    Then I should see the text "Email or password is incorrect"
    And I should be on "/sign-in"

  Scenario: Empty form shows field validation
    Given I open "/sign-in"
    When I click the button "Sign in"
    Then I should see the text "Enter your email."
    And I should see the text "Enter your password."

  @needs-login
  Scenario: A signed-in customer is sent away from the sign-in page
    Given I am signed in as the customer
    When I go to "/sign-in"
    Then I should end up on "/app"

  Scenario Outline: <area> is protected for visitors without a session
    Given I open "<path>"
    Then I should end up on "/sign-in"

    Examples:
      | area            | path                  |
      | Customer app    | /app                  |
      | Appointments    | /app/appointments     |
      | Booking         | /book                 |
      | Staff area      | /staff                |
      | Admin area      | /admin                |

  @mock-only
  Scenario: A customer cannot open the admin area
    Given I am signed in as the customer
    When I go to "/admin"
    Then I should end up on "/app"

  @mock-only
  Scenario: A veterinarian cannot open the customer app
    Given I am signed in as the vet
    When I go to "/app"
    Then I should end up on "/staff"

  @mock-only
  Scenario: Signing out ends the session
    Given I am signed in as the customer
    When I go to "/app/settings"
    And I click the button "Sign out"
    Then I should end up on "/sign-in"
    When I go to "/app"
    Then I should end up on "/sign-in"
