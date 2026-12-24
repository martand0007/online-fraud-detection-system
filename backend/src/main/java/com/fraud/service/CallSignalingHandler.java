package com.fraud.service;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Component
public class CallSignalingHandler extends TextWebSocketHandler {

    private final ConcurrentHashMap<String, Set<WebSocketSession>> rooms =
            new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {

        String roomId = extractRoomId(session);

        if (roomId == null || !roomId.matches("[A-Za-z0-9_-]{1,64}")) {
            session.close(CloseStatus.BAD_DATA);
            return;
        }

        Set<WebSocketSession> room =
                rooms.computeIfAbsent(roomId, key -> new CopyOnWriteArraySet<>());

        synchronized (room) {

            if (room.size() >= 2) {
                session.close(CloseStatus.POLICY_VIOLATION);
                return;
            }

            session.getAttributes().put("roomId", roomId);
            room.add(session);

            if (room.size() == 1) {
                send(session, "{\"type\":\"waiting\"}");
            } else {
                broadcast(room, session, "{\"type\":\"peer-joined\"}");
                send(session, "{\"type\":\"peer-joined\"}");
            }
        }
    }

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message
    ) {

        Object roomValue = session.getAttributes().get("roomId");

        if (roomValue == null) {
            return;
        }

        Set<WebSocketSession> room = rooms.get(roomValue.toString());

        if (room != null) {
            broadcast(room, session, message.getPayload());
        }
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status
    ) {

        Object roomValue = session.getAttributes().get("roomId");

        if (roomValue == null) {
            return;
        }

        String roomId = roomValue.toString();
        Set<WebSocketSession> room = rooms.get(roomId);

        if (room == null) {
            return;
        }

        synchronized (room) {
            room.remove(session);

            broadcast(room, session, "{\"type\":\"peer-left\"}");

            if (room.isEmpty()) {
                rooms.remove(roomId, room);
            }
        }
    }

    private String extractRoomId(WebSocketSession session) {

        if (session.getUri() == null) {
            return null;
        }

        String path = session.getUri().getPath();
        int lastSlash = path.lastIndexOf('/');

        if (lastSlash < 0 || lastSlash == path.length() - 1) {
            return null;
        }

        return path.substring(lastSlash + 1);
    }

    private void broadcast(
            Set<WebSocketSession> room,
            WebSocketSession sender,
            String message
    ) {

        for (WebSocketSession participant : room) {
            if (!participant.getId().equals(sender.getId())) {
                send(participant, message);
            }
        }
    }

    private void send(WebSocketSession session, String message) {

        if (session.isOpen()) {
            try {
                session.sendMessage(new TextMessage(message));
            } catch (IOException exception) {
                System.err.println(
                        "Unable to send call signalling message: "
                                + exception.getMessage()
                );
            }
        }
    }
}
