package com.mentorplatform.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SessionLifecycleScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    SessionLifecycleScheduler.class
            );

    private final SessionService sessionService;

    public SessionLifecycleScheduler(
            SessionService sessionService) {

        this.sessionService = sessionService;

    }

    // ================= AUTOMATIC SESSION SYNCHRONIZATION =================

    @Scheduled(
            fixedDelay = 60000,
            initialDelay = 10000
    )
    public void synchronizeSessions() {

        try {

            int updatedSessions =
                    sessionService.synchronizeExpiredSessions();

            if (updatedSessions > 0) {

                logger.info(
                        "Session lifecycle synchronized. Updated sessions: {}",
                        updatedSessions
                );

            }

        } catch (Exception exception) {

            logger.error(
                    "Automatic session synchronization failed.",
                    exception
            );

        }

    }

}