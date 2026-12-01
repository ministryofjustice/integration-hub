# PagerDuty for Integration Hub

The Integration Hub team owns three PagerDuty business services: Managed File
Transfer, API Platform and Events platform. We manage the team, its members and
those services here. To change what visitors see on the [public status page](https://status.integration-hub.service.justice.gov.uk/),
edit the page in PagerDuty.

## Add someone to the team

First check whether the person already has a PagerDuty account. In [users.tf](./users.tf),
add them to **one** of the following lists. Keep the existing entries.

**Already has an account:** add a line inside `existing_users` using the email
on their PagerDuty profile:

```hcl
"alex.smith" = { email = "alex.smith@example.org" }
```

The plan should add a team membership, not a user account. If they're already
on the Integration Hub team, import their membership rather than creating it again.

**Needs a new account:** add an entry inside `new_users`:

```hcl
"sam.jones" = { name = "Sam Jones", email = "sam.jones@example.org" }
```

The plan should add **both** the user account and the team membership. Don't
remove someone from `new_users` just to take them off the team: that can
delete their PagerDuty account too.

Both paths grant the `manager` role on the Integration Hub team. Only add
someone here if they should manage the team.

## Change a service

Edit [business-services.tf](./business-services.tf) to change a business service.
[service-dependencies.tf](./service-dependencies.tf) links Managed File Transfer
to **Integration Hub File Transfer High Priority Alerts**. Modernisation Platform
owns that technical service and its alert routing. API Platform and Events
platform have no technical service dependencies defined here. Before adding a
team or business service, check whether it already exists and import it if needed.

## Review and deploy

1. Open a PR to `main` from a branch in this repo. In the [PR workflow](../../.github/workflows/pagerduty-plan.yml),
   review **Plan PagerDuty production** for unexpected changes. Fork PRs run
   formatting and validation only.
2. After merge, check **Apply PagerDuty production** in the [apply workflow](../../.github/workflows/pagerduty-apply.yml).
   It makes a fresh plan and skips apply if `main` has moved; an unrelated push
   might not trigger another run. Check the summary before assuming the change
   is live. For a membership change, confirm the person appears on the team.

## Credentials and state

Set the `PRODUCTION_ACCOUNT_ID` repository secret and check that the production
AWS role can access the state bucket, KMS key and `pagerduty/api-key` secret.
Confirm the token belongs to the intended PagerDuty account and can manage the
resources in the plan. Store it as a single line in Secrets Manager, not in
GitHub or a `.tfvars` file.

PR plans can access production state and the same PagerDuty token as apply. If
the token can write, PR code can too. Only run trusted PR code and keep `main`
protected. The AWS role must trust the PR OIDC subject for plans; don't add a
GitHub environment to the apply job without updating its OIDC trust.

For state and lock settings, see [backend.tf](./backend.tf). If a lock is left
behind, check that no job is running before an administrator unlocks it.
