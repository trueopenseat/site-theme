+++
title = "Installing True Open Seat Hub"
weight = 1
aliases = ["/old-install/"]
description = "Build the Hub from source and run it with the testing backend."

[extra]
nav_title = "Install"
source = "docs/install.md"
source_url = "https://docs.example.test/source/"
edit_url = "https://docs.example.test/source/"
+++

## Read this first

Nothing has been released: you build from source, or build the package yourself. The [README](@/reference/hub-toml.md) says what has been verified and what has not; [Platforms](@/start/long.md) says on which systems.

{% callout(kind="warning") %}
**The `process` backend is for testing only.** It runs every application, and every package installation, as the Hub's own user, with no sandbox. It gives no isolation between applications, and none between an application and the Hub. The quick start uses it because it needs no root and no systemd.
{% end %}

**The `systemd` backend is the one for real use.** It needs systemd 252 or later, and the packages `passt` and `libnss-systemd`. `openseat-hub check` has the root helper attempt every forbidden action on your host and tells you which protections hold there.

## Quick start for evaluation

These steps run a Hub with the `process` backend on one Linux machine, and deploy a small FastAPI application to it. Every command below was run as written during the writing of this guide.

You need:

- Linux.
- Rust. The version is pinned in `rust-toolchain.toml`; `rustup` installs it by itself.
- uv on the `PATH`.
- Python 3.11 or newer as `python3` on the `PATH`.

Use two terminals: one for the Hub, one for the client.

### 1. Build

In the repository:

```bash
cargo build -p openseat-hub -p openseat-cli
export PATH="$PWD/target/debug:$PATH"
```

### 3. Write the configuration

```toml
[server]
hub_host = "localhost"
listen = "127.0.0.1:8080"
data_dir = "$EVAL/hub/data"
allow_insecure_cookies = true

[content]
mode = "subdomain"
domain = "apps.test"

# The testing backend: no root, no isolation.
[[backends]]
name = "testing"
kind = "process"
default = true
```

What the keys do:

| Key | What it does |
| --- | --- |
| `hub_host` | The name the Hub answers its API on. A request with any other `Host` gets status 421, unless it names a space. |
| `content.domain` | The domain of the spaces. A space named `hello` is served at `hello.apps.test`. It must differ from `hub_host`. |
| `allow_insecure_cookies` | Lets the Hub work over plain HTTP, and print `http://` addresses that include the port. |
| `[[backends]]` | Selects the testing backend. Without it the Hub uses the `systemd` backend, which needs the helper. |

{% callout(kind="note") %}
`apps.test` does not resolve in DNS. This guide reaches the space with a `Host` header instead. See [Using a browser](@/start/long.md) for names that resolve.
{% end %}

### 4. Check the configuration

```bash
openseat-hub check --config "$EVAL/hub/hub.toml"
```

The output begins with the warning that content is not isolated. It lists the interpreter and uv as found, lists each of the six protections as `MISSING` and `(not required)`, and ends with `result: ready`.

### 5. Create the administrator

```bash
openseat-hub init-admin --config "$EVAL/hub/hub.toml"
```

This prints a one-time password on standard output. It is shown only once and is valid for 24 hours. Run this command while the Hub is stopped: one process holds the database at a time.
