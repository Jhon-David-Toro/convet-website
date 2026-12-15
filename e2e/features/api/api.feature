@api @smoke
Feature: Authentication API of the website
  The Next.js route handlers sign users in and out and never leak the token to the browser.

  @needs-login
  Scenario: Login with valid credentials sets an httpOnly session cookie
    When I call POST "/api/auth/login" as the customer
    Then the response status should be 200
    And the session cookie should be httpOnly
    And the response body should not contain the access token

  Scenario: Login with wrong credentials is refused
    When I call POST "/api/auth/login" with email "nobody@example.com" and password "Wrong-pass1"
    Then the response status should be 401

  Scenario: Login with a malformed body is a bad request
    When I call POST "/api/auth/login" with an empty body
    Then the response status should be 400

  @needs-login
  Scenario: Logout clears the session cookie
    Given I am signed in as the customer
    When I call POST "/api/auth/logout"
    Then the session cookie should be cleared
    When I go to "/app"
    Then I should end up on "/sign-in"

  Scenario: Private areas are not cacheable
    When I request "/app" without following redirects
    Then the response header "cache-control" should contain "no-store"

  Scenario: Security headers are present
    When I request "/" without following redirects
    Then the response header "x-content-type-options" should contain "nosniff"
