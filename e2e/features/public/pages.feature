@public @smoke
Feature: Public pages
  Every public page of the website loads without errors and shows its main content.

  Scenario Outline: The public page <path> loads
    Given I open "<path>"
    Then I should see the heading "<heading>"
    And the page should not show a crash screen

    Examples:
      | path                    | heading                                        |
      | /                       | Same heart                                     |
      | /services               | Care for every stage                           |
      | /products               | Medications, supplements                       |
      | /reviews                | What owners say about us                       |
      | /contact                | Talk to us                                     |
      | /privacy                | Privacy policy                                 |
      | /terms                  | Terms & conditions                             |
      | /sign-in                | Welcome back                                   |
      | /sign-up                | Create your account                            |
      | /forgot-password        | Reset your password                            |
      | /verify-email           | Check your email                               |
      | /two-step-verification  | 2-step verification                            |

  Scenario: An unknown address shows the friendly 404 page
    Given I open "/this-page-does-not-exist"
    Then I should see the heading "This page wandered off"
    And I should see the text "Popular pages"

  Scenario: The 404 page links back to the main areas
    Given I open "/nope"
    When I click the link "Back to home"
    Then I should end up on "/"
