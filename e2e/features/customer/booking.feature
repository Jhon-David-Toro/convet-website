@customer @booking @mock-only
Feature: Book a visit
  Customers pick a pet, a service, a vet, a day and a time, and the request reaches the backend.

  Background:
    Given I am signed in as the customer

  Scenario: The booking flow opens on the pet step
    When I go to "/book"
    Then I should see the heading "Who is the visit for?"
    And I should see the text "Luna"

  Scenario: A customer books a general consultation for Luna with any available vet
    When I go to "/book"
    And I book "General consultation" for "Luna" with "Any available vet" on "Friday, October 16" at "9:10"
    Then I should see the heading "Request confirmed"
    When I click the link "Go to my appointments"
    Then I should end up on "/app/appointments"
    And I should see the text "General consultation"

  Scenario: The service chosen in the catalog is pre-selected
    When I go to "/book?service=general-consultation"
    Then I should see the text "General consultation"

  Scenario: The Book a visit button of the app leads to the booking page
    When I go to "/app"
    And I click the link "Book a visit"
    Then I should end up on "/book"
