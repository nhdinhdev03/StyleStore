package com.shopethethao.auth.security.oauth2google;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private static final Logger logger = LoggerFactory.getLogger(CustomOAuth2UserService.class);

    @Autowired
    private GoogleAuthService googleAuthService;

    @Override
    public OAuth2User loadUser(OAuth2UserRequest oAuth2UserRequest) throws OAuth2AuthenticationException {
        OAuth2User oAuth2User = super.loadUser(oAuth2UserRequest);

        try {
            return processOAuth2User(oAuth2UserRequest, oAuth2User);
        } catch (AuthenticationException ex) {
            throw ex;
        } catch (Exception ex) {
            logger.error("OAuth2 authentication error: {}", ex.getMessage());
            throw new InternalAuthenticationServiceException(ex.getMessage(), ex);
        }
    }

    private OAuth2User processOAuth2User(OAuth2UserRequest oAuth2UserRequest, OAuth2User oAuth2User) {
        String provider = oAuth2UserRequest.getClientRegistration().getRegistrationId();
        if (!"google".equalsIgnoreCase(provider)) {
            throw new OAuth2AuthenticationException("Đăng nhập bằng " + provider + " chưa được hỗ trợ.");
        }

        GoogleOAuth2UserInfo userInfo = new GoogleOAuth2UserInfo(oAuth2User.getAttributes());
        if (!StringUtils.hasText(userInfo.getEmail()) || !StringUtils.hasText(userInfo.getId())) {
            throw new OAuth2AuthenticationException("Không lấy được email hoặc định danh từ Google.");
        }

        Boolean emailVerified = Boolean.TRUE.equals(oAuth2User.getAttributes().get("email_verified"));
        if (!emailVerified) {
            throw new OAuth2AuthenticationException("Email Google chưa được xác minh.");
        }

        VerifiedGoogleUser verified = new VerifiedGoogleUser(
                userInfo.getId(),
                userInfo.getEmail(),
                userInfo.getName(),
                userInfo.getImageUrl(),
                true);

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateOrRegister(verified);
        return OAuth2UserPrincipal.create(result.account(), oAuth2User.getAttributes(), result.isNewUser());
    }
}
