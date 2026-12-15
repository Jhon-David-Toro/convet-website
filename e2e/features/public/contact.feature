@public @contact
Feature: Contact form
  Visitors can write to the clinic and reach it by WhatsApp or phone.

  Scenario: Sending an empty form shows what is missing
    Given I open "/contact"
    When I click the button "Send message"
    Then I should see the text "Enter your name."
    And I should see the text "Enter an email like name@example.com."
    And I should see the text "Choose a topic."
    And I should see the text "Write a short message."
    And I should see the text "Please agree so we can reply to you."

  Scenario: An invalid email is reported
    Given I open "/contact"
    When I fill "Your name" with "Maria Tester"
    And I fill "Email" with "not-an-email"
    And I click the button "Send message"
    Then I should see the text "Enter an email like name@example.com."

  Scenario: A complete message is sent
    Given I open "/contact"
    When I fill the contact form with topic "Appointment" and message "I would like to know your vaccination prices."
    And I click the button "Send message"
    Then I should see the text "Message sent"
    And I should see the text "We will reply by email or WhatsApp"

  Scenario: Sending another message resets the form
    Given I open "/contact"
    When I fill the contact form with topic "General question" and message "Do you treat birds?"
    And I click the button "Send message"
    And I click the button "Send another message"
    Then I should see the heading "Send a message"

  Scenario: The page offers WhatsApp, phone and opening hours
    Given I open "/contact"
    Then I should see the text "Opening hours"
    And the link "WhatsApp" should point to "wa.me"
    And the link "+297 593 0404" should point to "tel:"
    And I should see the text "Sunday & public holidays"
