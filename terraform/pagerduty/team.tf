resource "pagerduty_team" "integration_hub" {
  name        = "Integration Hub"
  description = "Owns and manages Integration Hub PagerDuty services, incidents, and status page communications."
}

locals {
  user_ids = merge(
    {
      for key, user in
      data.pagerduty_user.existing :
      key => user.id
    },
    {
      for key, user in
      pagerduty_user.new :
      key => user.id
    }
  )
  member_keys = setunion(
    keys(local.existing_users),
    keys(local.new_users)
  )
}



resource "pagerduty_team_membership" "integration_hub" {
  for_each = local.member_keys

  team_id = pagerduty_team.integration_hub.id
  user_id = local.user_ids[each.key]
  role    = "manager"
}
