--
-- PostgreSQL database dump
--

\restrict FNgIhC0nU1UVceVrZov0a0agedbDOXAYdKXMnjhgGGIeb0MhiGDhUfgXGV57tey

-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: deliveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deliveries (
    id uuid NOT NULL,
    created_at timestamp(6) with time zone,
    updated_at timestamp(6) with time zone,
    carrier character varying(255),
    city character varying(255),
    country character varying(255),
    estimated_delivery_date timestamp(6) with time zone,
    order_id uuid NOT NULL,
    postal_code character varying(255),
    recipient_name character varying(255),
    state character varying(255),
    status character varying(255),
    street character varying(255),
    tracking_number character varying(255),
    user_id uuid,
    version bigint,
    CONSTRAINT deliveries_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'CREATED'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: deliveries deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT deliveries_pkey PRIMARY KEY (id);


--
-- Name: deliveries ukk36n9p5v7dd96hpgkwybvbogt; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deliveries
    ADD CONSTRAINT ukk36n9p5v7dd96hpgkwybvbogt UNIQUE (order_id);


--
-- PostgreSQL database dump complete
--

\unrestrict FNgIhC0nU1UVceVrZov0a0agedbDOXAYdKXMnjhgGGIeb0MhiGDhUfgXGV57tey

