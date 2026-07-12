CREATE TABLE
    user_profiles (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            birth_date DATE NOT NULL,
            email VARCHAR(255) NOT NULL,
            first_name VARCHAR(255) NOT NULL,
            last_name VARCHAR(255) NOT NULL,
            phone_number VARCHAR(255) NOT NULL,
            profile_image_url VARCHAR(255),
            status VARCHAR(255),
            username VARCHAR(255) NOT NULL,
            version BIGINT,
            CONSTRAINT user_profiles_pkey PRIMARY KEY (id),
            CONSTRAINT uk_user_profiles_email UNIQUE (email),
            CONSTRAINT user_profiles_status_check CHECK (
                status IN ('ACTIVE', 'SUSPENDED', 'PENDING_DELETION')
            )
    );

CREATE TABLE
    addresses (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            alias VARCHAR(255),
            city VARCHAR(255),
            country_code VARCHAR(2),
            instructions TEXT,
            is_default BOOLEAN NOT NULL,
            postal_code VARCHAR(255),
            state VARCHAR(255),
            street VARCHAR(255),
            version BIGINT,
            user_id UUID NOT NULL,
            CONSTRAINT addresses_pkey PRIMARY KEY (id),
            CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES user_profiles (id)
    );