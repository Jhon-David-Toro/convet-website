@customer @pets @mock-only
Feature: My pets
  Customers register their pets and keep their profile up to date.

  Background:
    Given I am signed in as the customer

  Scenario: The pets list shows the registered pets
    When I go to "/app/pets"
    Then I should see the heading "My pets"
    And I should see the text "Luna"
    And I should see the text "Labrador"

  Scenario: The home of the app shows the pets and the booking shortcut
    Then I should see the heading "Your pets"
    And I should see the heading "Luna"
    And the link "Book a visit" should point to "/book"

  Scenario: Registering a new pet
    When I go to "/app/pets"
    And I register a pet named "Milo" of species "Cat"
    Then I should see the text "Milo"
    And I should see the text "2 pets"

  Scenario: A pet needs a name and a species
    When I go to "/app/pets"
    And I open the add pet form
    And I click the button "Save pet"
    Then I should see the text "Enter"

  Scenario: Opening the profile of a pet
    When I go to "/app/pets"
    And I click the link "View profile"
    Then I should end up on "/app/pets/99999999-9999-4999-8999-999999999999"
    And I should see the heading "Luna"

  Scenario: The medical history of a pet comes from the clinic records
    When I go to "/app/pets/99999999-9999-4999-8999-999999999999"
    And I open the tab "History"
    Then I should see the text "Routine check-up"

  Scenario: Editing the name of a pet
    When I go to "/app/pets/99999999-9999-4999-8999-999999999999"
    And I click the button "Edit pet"
    And I fill "Name" with "Luna Belle"
    And I click the button "Save changes"
    Then I should see the heading "Luna Belle"

  Scenario: Archiving a pet removes it from the list
    When I go to "/app/pets/99999999-9999-4999-8999-999999999999"
    And I click the button "Archive pet"
    And I confirm archiving the pet
    Then I should end up on "/app/pets"
    And I should not see the text "Labrador"
