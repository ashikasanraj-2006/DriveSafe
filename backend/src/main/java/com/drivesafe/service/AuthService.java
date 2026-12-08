package com.drivesafe.service;

import com.drivesafe.dto.LoginRequest;
import com.drivesafe.dto.LoginResponse;
import com.drivesafe.dto.RegisterRequest;
import com.drivesafe.dto.RegisterResponse;
import com.drivesafe.entity.EmergencyContact;
import com.drivesafe.entity.User;
import com.drivesafe.repository.EmergencyContactRepository;
import com.drivesafe.repository.UserRepository;
import com.drivesafe.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final EmergencyContactRepository contactRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            EmergencyContactRepository contactRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.contactRepository = contactRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }


    // ============================================================
    // REGISTER
    // ============================================================

    @Transactional
    public RegisterResponse register(RegisterRequest request) {

        if (!request.password().equals(request.confirmPassword())) {
            throw new IllegalArgumentException("Passwords do not match");
        }

        String email = request.email().toLowerCase().trim();
        String phone = request.phone().trim();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                    "Email is already registered"
            );
        }

        if (userRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException(
                    "Phone number is already registered"
            );
        }

        User user = new User();

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPassword(
                passwordEncoder.encode(request.password())
        );
        user.setGender(request.gender());
        user.setDateOfBirth(request.dateOfBirth());
        user.setActive(true);

        User savedUser = userRepository.save(user);


        // ========================================================
        // EMERGENCY CONTACT
        // ========================================================

        EmergencyContact contact = new EmergencyContact();

        contact.setUser(savedUser);
        contact.setContactName(
                request.emergencyContactName().trim()
        );
        contact.setRelationship(
                request.relationship().trim()
        );
        contact.setPhoneNumber(
                request.emergencyPhone().trim()
        );
        contact.setPrimary(true);

        contactRepository.save(contact);


        return new RegisterResponse(
                savedUser.getUserId(),
                savedUser.getFullName(),
                savedUser.getEmail(),
                "Registration successful"
        );
    }


    // ============================================================
    // LOGIN - EMAIL OR PHONE
    // ============================================================

    public LoginResponse login(LoginRequest request) {

        String loginId = request.loginId().trim();

        User user;


        // ========================================================
        // EMAIL LOGIN
        // ========================================================

        if (loginId.contains("@")) {

            user = userRepository
                    .findByEmail(loginId.toLowerCase())
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Invalid email or password"
                            )
                    );

        }

        // ========================================================
        // PHONE LOGIN
        // ========================================================

        else {

            user = userRepository
                    .findByPhone(loginId)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Invalid phone number or password"
                            )
                    );
        }


        // ========================================================
        // ACCOUNT STATUS
        // ========================================================

        if (!user.isActive()) {

            throw new IllegalArgumentException(
                    "Account is inactive"
            );
        }


        // ========================================================
        // PASSWORD CHECK
        // ========================================================

        if (!passwordEncoder.matches(
                request.password(),
                user.getPassword()
        )) {

            throw new IllegalArgumentException(
                    "Invalid email/phone or password"
            );
        }


        // ========================================================
        // JWT TOKEN
        // ========================================================

        String token = jwtService.generateToken(
                user.getUserId(),
                user.getEmail()
        );


        // ========================================================
        // RESPONSE
        // ========================================================

        return new LoginResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                token
        );
    }
}