import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(sessionCookieName)?.value;
    const session = verifySession(token);

    if (!session) {
      return NextResponse.json(
        { error: "Please sign in first." },
        { status: 401 },
      );
    }

    const directClients = await prisma.user.findMany({
      where: { referredById: session.userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        createdAt: true,
        membershipStatus: true,
        membershipPaidAt: true,
      },
    });

    const directIds = directClients.map((client) => client.id);
    const indirectClients = directIds.length
      ? await prisma.user.findMany({
          where: { referredById: { in: directIds } },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            createdAt: true,
            membershipStatus: true,
            membershipPaidAt: true,
          },
        })
      : [];

    const networkClients = [
      ...directClients.map((client) => ({ ...client, level: 1 })),
      ...indirectClients.map((client) => ({ ...client, level: 2 })),
    ];

    const sourceUserIds = networkClients.map((client) => client.id);
    const rewards = sourceUserIds.length
      ? await prisma.referralReward.findMany({
          where: {
            recipientId: session.userId,
            sourceUserId: { in: sourceUserIds },
          },
          select: {
            sourceUserId: true,
            amount: true,
            level: true,
          },
        })
      : [];

    const clientsWithRewards = networkClients.map((client) => {
      const clientRewards = rewards.filter(
        (reward) => reward.sourceUserId === client.id,
      );

      return {
        id: client.id,
        name: client.name,
        level: client.level,
        registeredAt: client.createdAt,
        membershipStatus: client.membershipStatus,
        membershipPaidAt: client.membershipPaidAt,
        rewardEarned: clientRewards.reduce(
          (total, reward) => total + Number(reward.amount),
          0,
        ),
      };
    });

    return NextResponse.json({
      status: true,
      total: networkClients.length,
      active: networkClients.filter(
        (client) => client.membershipStatus === "ACTIVE",
      ).length,
      pending: networkClients.filter(
        (client) => client.membershipStatus === "PENDING",
      ).length,
      directTotal: directClients.length,
      indirectTotal: indirectClients.length,
      clients: clientsWithRewards,
    });
  } catch (error) {
    console.error("Referral list error:", error);

    return NextResponse.json(
      { error: "Unable to load your referrals." },
      { status: 500 },
    );
  }
}
