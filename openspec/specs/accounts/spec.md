# accounts Specification

## Purpose

Lets a learner create and use a personal llmon account, keep it secure, recover access, and delete it together with all of their learning records.

## Requirements

### Requirement: Registration and sign-in

llmon SHALL let a visitor register with an email address and password and sign in through llmon's own sign-in. A failed sign-in SHALL NOT reveal whether the address has an account.

#### Scenario: Register and enter the workspace

- **WHEN** a visitor registers with a new email address and a password
- **THEN** they are signed in and the workspace Dashboard opens

#### Scenario: Wrong password

- **WHEN** someone signs in with a registered address and a wrong password
- **THEN** sign-in fails with the same message as for an unknown address

### Requirement: Attempt limits

llmon SHALL limit repeated sign-in, second-factor and password-recovery attempts per address and per account, and answer with a "try again later" message while a limit applies.

#### Scenario: Too many sign-in attempts

- **WHEN** more failed sign-in attempts than the limit are made for one account within the limit window
- **THEN** further attempts are refused with a "try again later" message, even with the correct password, until the window ends

### Requirement: Two-factor sign-in

A learner SHALL be able to switch on two-factor sign-in with an authenticator app. Switching it on SHALL issue one-time backup codes that are shown only once. An account with two-factor sign-in SHALL require a valid authenticator or backup code at every sign-in.

#### Scenario: Sign in with the second factor

- **WHEN** a learner with two-factor sign-in enters the correct password
- **THEN** llmon asks for a code and signs them in only after a valid authenticator or unused backup code

#### Scenario: Backup code is single use

- **WHEN** a learner signs in with a backup code they have already used
- **THEN** the code is refused

### Requirement: Password change

A signed-in learner SHALL be able to change their password after confirming the current one. A password change SHALL end every other session of that account.

#### Scenario: Other devices are signed out

- **WHEN** a learner changes their password on one device
- **THEN** requests from their sessions on other devices are refused and those devices return to sign-in

### Requirement: Password recovery

When mail delivery is configured, llmon SHALL send a one-time reset link that expires after 30 minutes. When mail is not configured, the recovery page SHALL say that reset by email is unavailable. The response to a recovery request SHALL NOT reveal whether the address has an account.

#### Scenario: Reset with a valid link

- **WHEN** a learner opens a reset link within 30 minutes and sets a new password
- **THEN** they can sign in with the new password and the link no longer works

#### Scenario: Mail not configured

- **WHEN** a visitor opens password recovery on an instance without mail settings
- **THEN** the page states that reset by email is not available and sends nothing

### Requirement: Account-scoped records

Every learning record SHALL belong to exactly one account. A learner SHALL only be able to read, change or delete their own records, and SHALL NOT reach the platform's generic data API.

#### Scenario: Another learner's record

- **WHEN** a signed-in learner requests a record that belongs to a different account
- **THEN** llmon answers as if the record did not exist

#### Scenario: Generic data API

- **WHEN** a signed-in learner without the admin role calls the platform's generic collection API
- **THEN** the request is refused

### Requirement: Account deletion

A learner SHALL be able to delete their own account after confirming their password. Deleting an account SHALL remove every record that belongs to it.

#### Scenario: Delete own account

- **WHEN** a learner confirms deletion with their password
- **THEN** their account and all of its records are removed and they are signed out
