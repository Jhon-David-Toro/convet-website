@public @landing
Feature: Landing page
  The home page presents the clinic and sends visitors to the main journeys.

  Scenario: The hero and the quick access cards are shown
    Given I open "/"
    Then I should see the heading "Same heart"
    And I should see the text "Visit the clinic"
    And the page title should contain "CONVET"

  Scenario Outline: The quick access card <card> leads to <target>
    Given I open "/"
    When I click the quick access card "<card>"
    Then I should end up on "<target>"

    Examples:
      | card     | target    |
      | Services | /services |
      | Products | /products |
      | My pets  | /sign-in  |

  Scenario: Book a visit sends a visitor without session to sign in
    Given I open "/"
    When I click the link "Book a visit"
    Then I should end up on "/sign-in"

  Scenario: The clinic location offers map directions
    Given I open "/"
    Then the link "Get directions" should point to "google.com/maps"

  @mobile
  Scenario: The landing page works on a phone
    Given I open "/"
    Then I should see the heading "Same heart"
    And the page should not show a crash screen

  @mobile
  Scenario: The contact page works on a phone
    Given I open "/contact"
    Then I should see the heading "Talk to us"
