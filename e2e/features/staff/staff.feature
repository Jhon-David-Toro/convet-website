@staff @mock-only
Feature: Veterinarian area
  Veterinarians see their day, open patient records and document the visits.

  Background:
    Given I am signed in as the vet

  Scenario Outline: The staff page <path> loads
    When I go to "<path>"
    Then I should see the heading "<heading>"
    And the page should not show a crash screen

    Examples:
      | path                | heading       |
      | /staff              | Needs attention |
      | /staff/schedule     | Appointments  |
      | /staff/patients     | Patients      |
      | /staff/inventory    | Inventory     |
      | /staff/notifications | Notifications |

  Scenario: The staff navigation reaches every section
    Then I should see a link named "Schedule"
    And I should see a link named "Patients"
    And I should see a link named "Clients"
    And I should see a link named "Inventory"

  Scenario: The patient record shows the pet and its history from the backend
    When I go to "/staff/patients/99999999-9999-4999-8999-999999999999"
    Then I should see the heading "Luna"
    And I should see the text "General consultation"

  Scenario: The client record lists the owner and the pets
    When I go to "/staff/clients/11111111-1111-4111-8111-111111111111"
    Then I should see the heading "Maria Tester"
    And I should see the text "Luna"

  Scenario: The visit record loads the medical record written by the clinic
    When I go to "/staff/visits/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1"
    Then I should see the heading "New visit · Luna"
    And the field "Diagnosis" should have the value "Routine check-up"

  Scenario: Finishing a visit saves the diagnosis and the customer can read it
    When I go to "/staff/visits/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1"
    And I fill "Diagnosis" with "Mild dental tartar"
    And I fill "Plan" with "Dental cleaning in two weeks"
    And I click the button "Finish & sign"
    Then I should end up on "/staff"
    When I sign in as the customer without leaving the page
    And I go to "/app/health-records"
    Then I should see the text "Mild dental tartar"

  Scenario: A veterinarian cannot open the admin area
    When I go to "/admin"
    Then I should end up on "/staff"
