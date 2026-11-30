# 5. Store API logs in API accounts

Date: 2026-11-30

## Status

🤔 Proposed

## Context

We may want to store logs from our API infra (e.g. Kong Gateway, API Catalogue) in CloudWatch for retention and analysis purposes. We think the best place to do this is in our dedicated AWS API accounts.

CloudWatch makes it easy to securely and auditably store, manage, and analyse logs in retention periods that
align with Justice standards.

## Decision

We will store API logs in the dedicated AWS API accounts to ensure proper retention and analysis. This will centralise log management and make it easier to monitor and audit API activity.

## Consequences

- API logs will be stored in the dedicated AWS API accounts

- This will centralise log management and make it easier to monitor and audit API activity

- Retention policies can be applied consistently across all API logs

- Analysis and alerting can be performed on a unified set of logs
