package com.devsandbugs.exception;

public class BadRequestBusinessException extends RuntimeException {
    public BadRequestBusinessException(String message) { super(message); }
}
