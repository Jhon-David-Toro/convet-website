@customer @appointments @mock-only
Feature: My appointments
  Customers see their visits and can cancel or reschedule them.

  Background:
    Given I am signed in as the customer

  Scenario: Upcoming visits are listed with service, pet and vet
    When I go to "/app/appointments"
    Then I should see the heading "Appointments"
    And I should see the text "General consultation"
    And I should see the text "Vaccination"
    And I should see the text "Dr. Ana Vet"

  Scenario: Past and cancelled tabs are available
    When I go to "/app/appointments"
    And I open the tab "Past"
    Then I should see the text "Completed"
    When I open the tab "Cancelled"
    Then the page should not show a crash screen

  Scenario: Cancelling an appointment moves it to the cancelled tab
    When I go to "/app/appointments"
    And I cancel the first appointment with the reason "I cannot attend"
    Then I should see the text "Cancelled"
    When I open the tab "Cancelled"
    Then I should see the text "Cancelled"

  Scenario: Keeping the appointment closes the cancel dialog
    When I go to "/app/appointments"
    And I open the cancel dialog of the first appointment
    And I click the button "Keep appointment"
    Then I should not see the text "Reason for cancellation"

  Scenario: The reschedule action opens from the list
    When I go to "/app/appointments"
    And I click the button "Reschedule"
    Then the page should not show a crash screen

  Scenario: WhatsApp help is offered for late changes
    When I go to "/app/appointments"
    Then I should see the text "Need to change something within 24 hours?"
    And the link "Chat on WhatsApp" should point to "wa.me"
