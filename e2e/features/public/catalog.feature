@public @catalog
Feature: Services, products and reviews
  Visitors browse what the clinic offers before booking.

  Scenario: The services catalog lists the service families
    Given I open "/services"
    Then I should see the text "Consultations"
    And I should see the text "Vaccinations"
    And I should see the text "Treatments"

  Scenario: A service detail page loads
    Given I open "/services"
    When I click the link "View details"
    Then I should end up on "/services"
    And the page should not show a crash screen

  Scenario: Booking a consultation from the catalog requires an account
    Given I open "/services"
    When I click the link "Book consultation"
    Then I should end up on "/sign-in"

  Scenario: The products catalog can be filtered by category
    Given I open "/products"
    When I click the button "Supplements"
    Then I should see the text "Joint support chews"

  Scenario: A product detail page loads
    Given I open "/products/joint-support-chews"
    Then I should see the heading "Joint support chews"
    And the page should not show a crash screen

  Scenario: The reviews page loads
    Given I open "/reviews"
    Then I should see the heading "What owners say about us"

  Scenario: Robots and sitemap are published
    Then the address "/robots.txt" should answer with status 200
    And the address "/sitemap.xml" should answer with status 200
