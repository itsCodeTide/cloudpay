package com.cloudpay.infrastructure.security;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

public final class CloudPayUserId {
    private static final UUID CLERK_NAMESPACE = UUID.fromString("a5c2f54a-1c85-4f4a-8d39-9bf52e449d12");

    private CloudPayUserId() {}

    public static UUID fromSubject(String subject) {
        if (subject == null || subject.isBlank()) throw new IllegalArgumentException("Missing authenticated subject");
        try {
            return UUID.fromString(subject);
        } catch (IllegalArgumentException ignored) {
            try {
                MessageDigest md5 = MessageDigest.getInstance("MD5");
                md5.update(ByteBuffer.allocate(16)
                    .putLong(CLERK_NAMESPACE.getMostSignificantBits())
                    .putLong(CLERK_NAMESPACE.getLeastSignificantBits()).array());
                byte[] hash = md5.digest(subject.getBytes(StandardCharsets.UTF_8));
                hash[6] = (byte) ((hash[6] & 0x0f) | 0x30);
                hash[8] = (byte) ((hash[8] & 0x3f) | 0x80);
                ByteBuffer bytes = ByteBuffer.wrap(hash);
                return new UUID(bytes.getLong(), bytes.getLong());
            } catch (java.security.NoSuchAlgorithmException ex) {
                throw new IllegalStateException("UUID algorithm unavailable", ex);
            }
        }
    }
}
