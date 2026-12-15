@admin @mock-only
Feature: Administration
  Administrators run the clinic: appointments, clients, stock, services, team, reviews and settings.

  Background:
    Given I am signed in as the admin

  Scenario Outline: The admin page <path> loads
    When I go to "<path>"
    Then I should see the heading "<heading>"
    And the page should not show a crash screen

    Examples:
      | path                      | heading            |
      | /admin                    | Inventory alerts   |
      | /admin/appointments       | Appointments       |
      | /admin/schedule           | Needs attention    |
      | /admin/clients            | Clients & pets     |
      | /admin/inventory          | Stock              |
      | /admin/inventory/receive  | Receive            |
      | /admin/products           | Products           |
      | /admin/suppliers          | Suppliers          |
      | /admin/services           | Services           |
      | /admin/locations          | Locations          |
      | /admin/team               | Team               |
      | /admin/reviews            | Reviews            |
      | /admin/notifications      | Notifications      |
      | /admin/settings           | Settings           |

  Scenario: Locations come from the backend and can be deactivated
    When I go to "/admin/locations"
    Then I should see the text "CONVET Savaneta"
    And I should see the text "Active"
    When I click the button "Deactivate"
    Then I should see the text "Inactive"

  Scenario: The team page lists the staff members of the backend
    When I go to "/admin/team"
    Then I should see the text "Ana Vet"
    And I should see the text "VET-001"

  Scenario: The invite form of the team page opens
    When I go to "/admin/team"
    And I click the button "Invite team member"
    Then I should see the text "Staff accounts are created by invitation only."
    And I should see the text "Send invitation"

  Scenario: The services page shows the services offered in the branch
    When I go to "/admin/services"
    Then I should see the text "General consultation"
    And I should see the text "Vaccination"

  Scenario: The new service form opens
    When I go to "/admin/services"
    And I click the button "New service"
    Then I should see the text "Create service"

  Scenario: Adding a supplier form opens and validates
    When I go to "/admin/suppliers"
    And I click the button "Add supplier"
    And I click the button "Save supplier"
    Then the page should not show a crash screen

  # The public reviews list is cached by Next.js (revalidate 600 s, persisted in .next/cache), so only the published
  # state is asserted: the moderation action revalidates that cache.
  Scenario: A review waits for moderation and is published on the website
    When I go to "/admin/reviews"
    Then I should see the text "Wonderful care for Luna!"
    When I publish the review of "Maria Tester"
    And I go to "/reviews"
    Then I should see the text "Wonderful care for Luna!"

  Scenario: Booking rules can be reviewed in the settings
    When I go to "/admin/settings"
    Then I should see the text "Booking rules"
    And I should see the text "Minimum notice for online booking"
