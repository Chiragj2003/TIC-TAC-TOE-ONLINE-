-- ========================================================
-- Tic-Tac-Toe Online Multiplayer: Supabase Database Schema
-- ========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Rooms Table
CREATE TABLE IF NOT EXISTS public.rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(6) UNIQUE NOT NULL,
    board JSONB NOT NULL DEFAULT '[null, null, null, null, null, null, null, null, null]'::jsonb,
    turn VARCHAR(1) NOT NULL DEFAULT 'X' CHECK (turn IN ('X', 'O')),
    status VARCHAR(20) NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_progress', 'won', 'draw')),
    winner VARCHAR(1) CHECK (winner IN ('X', 'O')),
    winning_line JSONB,
    player_x_id VARCHAR(64) NOT NULL,
    player_x_name VARCHAR(20) NOT NULL,
    player_x_connected BOOLEAN NOT NULL DEFAULT true,
    player_o_id VARCHAR(64),
    player_o_name VARCHAR(20),
    player_o_connected BOOLEAN DEFAULT false,
    rematch_requested_by VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for instant lookup by room code
CREATE INDEX IF NOT EXISTS idx_rooms_code ON public.rooms (code);

-- Enable Row Level Security (RLS)
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

-- Allow anonymous and public reads to find and play in rooms
CREATE POLICY "Public read access to rooms"
    ON public.rooms
    FOR SELECT
    USING (true);

-- Allow inserting new rooms
CREATE POLICY "Public insert access to rooms"
    ON public.rooms
    FOR INSERT
    WITH CHECK (true);

-- Allow updates to room state during gameplay
CREATE POLICY "Public update access to rooms"
    ON public.rooms
    FOR UPDATE
    USING (true);

-- Enable Supabase Realtime for rooms table
ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
