package com.shopethethao.auth.payload.response;

import com.fasterxml.jackson.annotation.JsonInclude;

public class MessageResponse {
  private String message;

  @JsonInclude(JsonInclude.Include.NON_NULL)
  private String code;

  public MessageResponse(String message) {
    this.message = message;
  }

  public MessageResponse(String message, String code) {
    this.message = message;
    this.code = code;
  }

  public String getMessage() {
    return message;
  }

  public void setMessage(String message) {
    this.message = message;
  }

  public String getCode() {
    return code;
  }

  public void setCode(String code) {
    this.code = code;
  }
}
