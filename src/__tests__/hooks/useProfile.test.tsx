import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  fetchFullOrganizerProfile,
  fetchPublicOrganizerProfile,
  fetchProfile,
  useFullOrganizerProfile,
  useMyProfile,
  usePublicOrganizerProfile,
} from "@/hooks/useProfile";
import {
  createQueryStub,
  resetSupabaseStub,
  supabaseStub,
} from "@/test-utils/supabase";

const createWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return { wrapper };
};

describe("useProfile hooks", () => {
  beforeEach(() => {
    resetSupabaseStub();
  });

  it("fetchProfile reads the full profiles table for authenticated profile access", async () => {
    const result = {
      data: {
        id: "user-1",
        name: "Ada Lovelace",
        headline: "Engineer",
        linkedin_id: "ada-lovelace",
      },
      error: null,
    };
    const query = createQueryStub({ maybeSingleResult: result });
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);

    supabaseStub.from.mockImplementationOnce((table) => {
      expect(table).toBe("profiles");
      return query;
    });

    const data = await fetchProfile("user-1");

    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.eq).toHaveBeenCalledWith("id", "user-1");
    expect(data).toEqual(result.data);
  });

  it("fetchFullOrganizerProfile reads the full profiles table without the self-profile retry", async () => {
    const result = { data: null, error: null };
    const query = createQueryStub({ maybeSingleResult: result });
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);

    supabaseStub.from.mockImplementationOnce((table) => {
      expect(table).toBe("profiles");
      return query;
    });

    const data = await fetchFullOrganizerProfile("organizer-1");

    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.eq).toHaveBeenCalledWith("id", "organizer-1");
    expect(query.maybeSingle).toHaveBeenCalledTimes(1);
    expect(data).toBeNull();
  });

  it("fetchPublicOrganizerProfile reads only from the public organizer view", async () => {
    const result = {
      data: {
        id: "user-1",
        name: "Ada Lovelace",
        avatar_url: "https://example.com/avatar.png",
      },
      error: null,
    };
    const query = createQueryStub({ maybeSingleResult: result });
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);

    supabaseStub.from.mockImplementationOnce((table) => {
      expect(table).toBe("public_organizer_profiles");
      return query;
    });

    const data = await fetchPublicOrganizerProfile("user-1");

    expect(query.select).toHaveBeenCalledWith("id, name, avatar_url");
    expect(query.eq).toHaveBeenCalledWith("id", "user-1");
    expect(data).toEqual(result.data);
  });

  it("usePublicOrganizerProfile disables the query until a user id is provided", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => usePublicOrganizerProfile(undefined), {
      wrapper,
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.status).toBe("pending");
  });

  it("useMyProfile disables the query until a user id is provided", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useMyProfile(undefined), {
      wrapper,
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.status).toBe("pending");
    expect(supabaseStub.from).not.toHaveBeenCalled();
  });

  it("useMyProfile stays idle when explicitly disabled", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useMyProfile("user-1", { enabled: false }),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.status).toBe("pending");
    expect(supabaseStub.from).not.toHaveBeenCalled();
  });

  it("useMyProfile runs when enabled with a user id", async () => {
    const profile = {
      id: "user-1",
      name: "Ada Lovelace",
      headline: "Engineer",
      linkedin_id: "ada-lovelace",
    };
    const query = createQueryStub({
      maybeSingleResult: { data: profile, error: null },
    });
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    supabaseStub.from.mockImplementationOnce((table) => {
      expect(table).toBe("profiles");
      return query;
    });

    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useMyProfile("user-1", { enabled: true }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.eq).toHaveBeenCalledWith("id", "user-1");
    expect(query.maybeSingle).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual(profile);
  });

  it("useFullOrganizerProfile disables the query until a user id is provided", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(() => useFullOrganizerProfile(undefined), {
      wrapper,
    });

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.status).toBe("pending");
    expect(supabaseStub.from).not.toHaveBeenCalled();
  });

  it("useFullOrganizerProfile stays idle when explicitly disabled", () => {
    const { wrapper } = createWrapper();

    const { result } = renderHook(
      () => useFullOrganizerProfile("organizer-1", { enabled: false }),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.status).toBe("pending");
    expect(supabaseStub.from).not.toHaveBeenCalled();
  });

  it("useFullOrganizerProfile runs when enabled with a user id", async () => {
    const profile = {
      id: "organizer-1",
      name: "Organizer One",
      headline: "Event Host",
      linkedin_id: "organizer-one",
    };
    const query = createQueryStub({
      maybeSingleResult: { data: profile, error: null },
    });
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    supabaseStub.from.mockImplementationOnce((table) => {
      expect(table).toBe("profiles");
      return query;
    });

    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useFullOrganizerProfile("organizer-1", { enabled: true }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.eq).toHaveBeenCalledWith("id", "organizer-1");
    expect(query.maybeSingle).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual(profile);
  });
});
