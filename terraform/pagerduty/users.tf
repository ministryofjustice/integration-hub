locals {
  existing_users = {
    "david.sibley" : {
      email = "david.sibley@digital.justice.gov.uk"
    }
    "sreelakshmi.ramesh" : {
      email = "sreelakshmi.ramesh@justice.gov.uk"
    }
  }

  new_users = {}
}

data "pagerduty_user" "existing" {
  for_each = local.existing_users
  email    = each.value.email
}

resource "pagerduty_user" "new" {
  for_each = local.new_users
  name     = each.value.name
  email    = each.value.email
}