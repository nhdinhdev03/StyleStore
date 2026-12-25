package com.shopethethao.auth.otp.util;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

@Component
public class OtpUtil {

  private static final SecureRandom SECURE_RANDOM = new SecureRandom();

  public String generateOtp() {
    int randomNumber = SECURE_RANDOM.nextInt(1_000_000);
    return String.format("%06d", randomNumber);
  }
}
