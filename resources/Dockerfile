FROM alpine@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f
# Alpine replaces older HAProxy patch packages on the same stable branch.
RUN apk add --no-cache busybox-extras squid=6.12-r0 'haproxy~3.2' tinyproxy=1.11.2-r0
USER 65534:65534
