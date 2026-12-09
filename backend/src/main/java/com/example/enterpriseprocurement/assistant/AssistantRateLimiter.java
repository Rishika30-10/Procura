package com.example.enterpriseprocurement.assistant;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple per-user sliding-window limiter (one minute), held in memory.
 * Good enough for a single instance; swap for a shared store if the app is scaled out.
 */
@Component
public class AssistantRateLimiter {

    private static final long WINDOW_MILLIS = 60_000L;

    private final Map<Long, Deque<Long>> hitsByUser = new ConcurrentHashMap<>();

    /** @return true when the call is allowed and has been counted. */
    public boolean tryAcquire(Long userId, int limitPerMinute) {
        if (limitPerMinute <= 0) {
            return false;
        }
        long now = System.currentTimeMillis();
        Deque<Long> hits = hitsByUser.computeIfAbsent(userId, key -> new ArrayDeque<>());
        synchronized (hits) {
            while (!hits.isEmpty() && now - hits.peekFirst() >= WINDOW_MILLIS) {
                hits.pollFirst();
            }
            if (hits.size() >= limitPerMinute) {
                return false;
            }
            hits.addLast(now);
            return true;
        }
    }
}
