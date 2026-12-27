# BuildFlow database backup and restoration

The database is the source of truth. A source-code ZIP or Git commit is **not** a database backup. Make an encrypted backup before changes, then set a recurring backup schedule using a trusted machine or managed Atlas backup if available for your tier. See https://www.mongodb.com/docs/database-tools/mongodump/ and https://www.mongodb.com/docs/database-tools/mongorestore/.

## Prerequisites

- Install compatible MongoDB Database Tools (`mongodump` and `mongorestore`, on PATH).
- Use a dedicated least-privilege database backup account and allow the backup host's IP in Atlas. Use a separate test cluster/account with restore permission for restore exercises. Do not grant write access to the production DB for restore drills.
- Use a restricted, encrypted disk with sufficient temp/output space. Store the backup passphrase (random, at least 24 characters) in a secure password manager, separately from encrypted archives. Losing it means losing the backup. Never commit URI, passphrase, private .env files or archives. Keep archives outside your repository.
- The backup tool encrypts the compressed dump stream with AES-256-GCM and a per-file random salt/nonce; it authenticates the entire archive before restore. Temporary tools config contains the URI and is deleted at end; verify/restore temporarily creates a plaintext archive on the trusted encrypted disk, cleaned up at end. A crash may leave temporary files. On shared systems, protect the temp directory and ensure Windows ACLs are restricted (POSIX modes alone do not secure Windows).

## Create and verify (PowerShell, from BuildFlow/backend)

Set these values privately in the current terminal. Using a masked prompt avoids placing secrets directly in command history.

```powershell
$env:BACKUP_DB_NAME = "buildflow"
$env:BACKUP_MONGODB_URI = [System.Net.NetworkCredential]::new("", (Read-Host "Backup database URI" -AsSecureString)).Password
$env:BACKUP_PASSPHRASE = [System.Net.NetworkCredential]::new("", (Read-Host "Private backup passphrase" -AsSecureString)).Password
$folder = "$HOME\BuildFlow-Private-Backups"
New-Item -ItemType Directory -Force $folder | Out-Null
$backup = Join-Path $folder ("buildflow-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".bfbak")
npm run db:backup -- "$backup"
npm run db:verify -- "$backup"
```

Always check exit codes. Existing destination files cannot be overwritten; incomplete dumps are not published. This is a logical per-database dump of the current records, including sensitive user records, not a transactionally consistent point-in-time cluster snapshot. Prefer managed point-in-time backup where available and avoid writes during a manual logical backup if consistent linked data is critical.

## Restore test (never restore over production)

On an isolated test cluster, create a separate restore connection and choose a fresh test database name. Verify the full archive before mongorestore. The script rejects the original database namespace, rejects a restore URI identical to the supplied source URI, excludes session records, uses a distinct target namespace prefixed restore_test_, and does not drop any collections. Different URI strings are not proof of different clusters: verify the destination in Atlas yourself. Do not use a populated test database.

```powershell
$env:RESTORE_MONGODB_URI = [System.Net.NetworkCredential]::new("", (Read-Host "ISOLATED test cluster URI" -AsSecureString)).Password
$target = "restore_test_" + (Get-Date -Format "yyyyMMddHHmmss")
npm run db:restore-test -- "$backup" "$target"
```

Check collection counts and representative references in the isolated database (projects, users, workers, schedules, expenses). Keep restored data private. Delete the isolated test DB through Atlas when safely identified and no longer needed. Do not expose a restored instance publicly. For a real recovery coordinate a planned cutover, rotate sessions and account-action tokens, and test access and data integrity.

```powershell
Remove-Item Env:BACKUP_MONGODB_URI,Env:RESTORE_MONGODB_URI,Env:BACKUP_PASSPHRASE -ErrorAction SilentlyContinue
```

Suggested initial policy: daily encrypted backups, keep 7 daily and 4 weekly copies in a restricted off-device storage location. Verify every archive; perform a restore drill monthly and before major releases. Monitor backup success, storage space, and recovery time. Automate only when secrets can be provided securely and failures are monitored. Atlas free tiers may not support managed snapshots; check your cluster's actual backup settings. No backup is created by installing or deploying this release. Initial codec tests validate roundtrip and tamper/wrong-key rejection; actual Atlas dump/restore requires the owner's credentials and tools.
