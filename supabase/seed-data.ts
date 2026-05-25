import { createClient } from "@supabase/supabase-js";
import { faker } from "@faker-js/faker";
import * as dotenv from "dotenv";

dotenv.config();

function eventCodeFromId(id: string): string {
  return id.replace(/-/g, "").substring(0, 6).toUpperCase();
}

const supabaseUrl = process.env.VITE_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error(
    "Missing VITE_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

type SeedRole = "attendee" | "organizer";

async function createSeedUser({
  name,
  headline,
  avatarUrl,
  linkedinId,
  role,
}: {
  name: string;
  headline: string;
  avatarUrl: string;
  linkedinId: string;
  role: SeedRole;
}): Promise<{ id: string } | null> {
  const { data, error } = await supabase.auth.admin.createUser({
    email: faker.internet.email(),
    email_confirm: true,
    user_metadata: {
      name,
      headline,
      picture: avatarUrl,
      sub: linkedinId,
    },
  });
  if (error || !data?.user) {
    console.error("Error creating auth user:", error);
    return null;
  }

  if (role === "organizer") {
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", data.user.id);
    if (updateError) {
      console.error("Error setting organizer role:", updateError);
    }
  }

  return { id: data.user.id };
}

async function seed() {
  console.log("🌱 Starting database seeding...");

  // Deterministic seed for reproducible results
  faker.seed(123);

  // 1. Create Test Organizers
  console.log("👤 Creating organizers...");
  const organizers: { id: string }[] = [];
  for (let i = 0; i < 5; i++) {
    const organizer = await createSeedUser({
      name: faker.person.fullName(),
      headline: `${faker.person.jobTitle()} @ ${faker.company.name()}`,
      avatarUrl: faker.image.avatar(),
      linkedinId: faker.string.uuid(),
      role: "organizer",
    });
    if (organizer) organizers.push(organizer);
  }

  // 2. Create Events
  console.log("📅 Creating events...");
  const events = [];
  for (const organizer of organizers) {
    // Each organizer has 2-4 events
    const eventCount = faker.number.int({ min: 2, max: 4 });
    for (let i = 0; i < eventCount; i++) {
      const id = faker.string.uuid();
      const name = `${faker.company.catchPhraseAdjective()} ${faker.commerce.department()} ${faker.helpers.arrayElement(["Meetup", "Workshop", "Dinner", "Mixer"])}`;
      const startsAt = faker.date.between({
        from: faker.date.recent({ days: 30 }),
        to: faker.date.soon({ days: 30 }),
      });
      const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000); // 2 hours later

      const { data, error } = await supabase
        .from("events")
        .insert({
          id,
          organizer_id: organizer.id,
          name,
          slug:
            faker.helpers.slugify(name).toLowerCase() +
            "-" +
            faker.string.alphanumeric(6),
          location: `${faker.location.streetAddress()}, ${faker.location.city()}`,
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
          short_code: eventCodeFromId(id),
        })
        .select()
        .single();

      if (error) console.error("Error creating event:", error);
      else events.push(data);
    }
  }

  // 3. Create Attendees and Attendances
  console.log("🎟️ Creating attendees and attendances...");
  for (const event of events) {
    // Each event has 5-15 attendees
    const attendeeCount = faker.number.int({ min: 5, max: 15 });
    for (let i = 0; i < attendeeCount; i++) {
      const attendee = await createSeedUser({
        name: faker.person.fullName(),
        headline: faker.person.jobTitle(),
        avatarUrl: faker.image.avatar(),
        linkedinId: faker.string.uuid(),
        role: "attendee",
      });

      if (!attendee) continue;

      const { error: aError } = await supabase.from("attendances").insert({
        event_id: event.id,
        user_id: attendee.id,
        created_at: faker.date
          .between({ from: event.starts_at, to: event.ends_at })
          .toISOString(),
      });

      if (aError) console.error("Error creating attendance:", aError);
    }
  }

  // 4. Create Feedback
  if (organizers.length === 0) {
    console.warn("⚠️  Skipping feedback — no organizers were created.");
  } else {
    console.log("💬 Creating feedback...");
    for (let i = 0; i < 20; i++) {
      const { error } = await supabase.from("feedback").insert({
        user_id: faker.helpers.arrayElement(organizers).id,
        type: faker.helpers.arrayElement(["bug", "feature", "other"]),
        message: faker.lorem.sentence(),
        page_path: faker.helpers.arrayElement([
          "/",
          "/dashboard",
          "/create-event",
        ]),
        created_at: faker.date.recent().toISOString(),
      });
      if (error) console.error("Error creating feedback:", error);
    }
  }

  console.log("✅ Seeding complete!");
}

seed().catch(console.error);
