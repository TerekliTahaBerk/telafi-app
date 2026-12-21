FROM postgres:17.12-alpine
COPY deploy/yedek.sh /usr/local/bin/yedek.sh
RUN chmod 755 /usr/local/bin/yedek.sh && mkdir -p /yedek && chown postgres:postgres /yedek
USER postgres
VOLUME /yedek
ENTRYPOINT []
CMD ["yedek.sh"]
