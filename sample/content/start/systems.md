+++
title = "Install on your system"
weight = 4

[extra]
nav_title = "Systems"
+++

{{ version_note() }}

{% callout(kind="tip") %}
Run `openseat-hub check` after every change to the configuration.
{% end %}

{% callout(kind="danger", title="Do not do this") %}
Never run the Hub as `root` with the `process` backend.
{% end %}

## Packages

{% tabs(labels="Ubuntu|Rocky Linux") %}
Install the packages with `apt`:

```bash
sudo apt install passt libnss-systemd
```

<!-- next tab -->

Install the packages with `dnf`:

```bash
sudo dnf install passt systemd
```
{% end %}

## After the packages

Start the Hub.
