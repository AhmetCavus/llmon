# administration Specification

## Purpose

Gives llmon operators a separate admin site to oversee and manage accounts, without access to any learner's skills, plans, sessions or evidence.

## Requirements

### Requirement: Admin access

The admin site SHALL be served separately from the learner workspace and SHALL only admit accounts with the admin or root role. The first administrator SHALL be created from configuration at first start.

#### Scenario: Learner opens the admin site

- **WHEN** an account with the user role signs in to the admin site
- **THEN** access is refused and no account data is shown

#### Scenario: First start

- **WHEN** llmon starts for the first time with the initial administrator configured
- **THEN** that administrator can sign in to the admin site

### Requirement: Account overview without content

The admin site SHALL show account totals and a list of accounts with their role, creation date and two-factor status. It SHALL NOT show any learning content.

#### Scenario: Review accounts

- **WHEN** an administrator opens the account list
- **THEN** each account shows its address, role, creation date and two-factor status, and no skills, plans, sessions or evidence

### Requirement: Account management

An administrator SHALL be able to grant or remove the admin role, switch off an account's two-factor sign-in, send a password-reset email and delete an account with all its records. Only root SHALL manage other administrators.

#### Scenario: Admin manages a learner

- **WHEN** an administrator deletes a learner's account
- **THEN** the account and every record that belongs to it are removed

#### Scenario: Admin cannot manage another admin

- **WHEN** an administrator without the root role tries to change or delete another administrator
- **THEN** the action is refused
