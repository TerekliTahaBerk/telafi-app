FROM dxflrs/garage:v2.6.0
COPY deploy/garage.toml /etc/garage.toml
CMD ["/garage", "server", "--single-node", "--default-bucket"]
