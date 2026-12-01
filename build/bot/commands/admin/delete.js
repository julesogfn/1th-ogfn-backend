import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import Users from '../../../model/user.js';
import Profiles from '../../../model/profiles.js';
import log from '../../../utilities/structs/log.js';
import axios from 'axios';

const WEBHOOK_URL = "https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw";

export const data = new SlashCommandBuilder()
    .setName('delete')
    .setDescription('Deletes a users account')
    .addUserOption(option => option
        .setName('user')
        .setDescription('The user whose account you want to delete')
        .setRequired(true))
    .addStringOption(option => option
        .setName('reason')
        .setDescription('The reason for deleting the account')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setDMPermission(false);

const logAction = (msg, isError = false) => {
    console.log(msg);
    if (isError) log.error(msg);
};

export async function execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const discordId = interaction.options.getUser('user').id;
    const targetUsername = interaction.options.getUser('user').username;
    const deletedByUsername = interaction.user.username;
    const deletedById = interaction.user.id;
    const reason = interaction.options.getString('reason');

    logAction(`Delete attempt by ${deletedByUsername} (Discord ID: ${deletedById}) for ${targetUsername} (Discord ID: ${discordId}) - Reason: ${reason}`);

    try {
        const targetUser = await Users.findOne({ discordId: discordId }).lean();

        if (!targetUser) {
            logAction(`User not found: ${discordId} - Attempted by ${deletedByUsername} (Discord ID: ${deletedById})`);
            await interaction.editReply({ content: "The selected user does not have an account", ephemeral: true });
            return;
        }

        const deleteAccount = await Users.deleteOne({ discordId: discordId });
        if (deleteAccount.deletedCount === 0) {
            const msg = `Failed to delete user account: ${targetUsername} (Discord ID: ${discordId})`;
            logAction(`${msg} - Attempted by ${deletedByUsername} (Discord ID: ${deletedById})`, true);
            await interaction.editReply({ content: "Failed to delete the account", ephemeral: true });
            return;
        }

        await Profiles.deleteOne({ accountId: targetUser.accountId }).lean();

        logAction(`Successfully deleted user: ${targetUsername} (Discord ID: ${discordId}) by ${deletedByUsername} (Discord ID: ${deletedById}) - Reason: ${reason}`);

        const embed = new EmbedBuilder()
            .setTitle("Account deleted")
            .setDescription(`User with Discord ID ${discordId} has been deleted`)
            .addFields(
                { name: "Reason", value: reason, inline: true },
                { name: "Deleted By", value: `\`${deletedByUsername}\` (ID: ${deletedById})`, inline: true }
            )
            .setColor("#ff6f00")
            .setFooter({
                text: "Arc",
                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed], ephemeral: true });

        const webhookEmbed = new EmbedBuilder()
            .setTitle("User Account Deleted")
            .setDescription("A User Account Has Been Deleted From Arc!")
            .addFields(
                { name: "User", value: `\`${targetUsername}\``, inline: true },
                { name: "Discord ID", value: `\`${discordId}\``, inline: true },
                { name: "Deleted By", value: `\`${deletedByUsername}\` (ID: ${deletedById})`, inline: true },
                { name: "Reason", value: reason, inline: false }
            )
            .setColor("#ff6f00")
            .setThumbnail(interaction.options.getUser('user')?.displayAvatarURL({ dynamic: true, size: 128 }))
            .setFooter({ text: "Arc", iconURL: null })
            .setTimestamp();

        try {
            await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
            logAction(`Webhook sent for deleting user: ${targetUsername} by ${deletedByUsername}`);
        } catch (error) {
            logAction(`Failed to send webhook for deleting user: ${targetUsername} by ${deletedByUsername} - Error: ${error.message}`, true);
        }

        try {
            await interaction.options.getUser('user')?.send({
                content: `Your account has been deleted by ${deletedByUsername}. Reason: ${reason}`,
            });
            logAction(`Message sent to deleted user: ${targetUsername} by ${deletedByUsername}`);
        } catch (error) {
            logAction(`Failed to send message to deleted user: ${targetUsername} by ${deletedByUsername} - Error: ${error.message}`, true);
        }
    } catch (error) {
        const msg = `Error deleting user: ${targetUsername} (Discord ID: ${discordId}) - Error: ${error.message}`;
        logAction(`${msg} - Attempted by ${deletedByUsername} (Discord ID: ${deletedById})`, true);
        await interaction.editReply({ content: "An error occurred while deleting the account", ephemeral: true });
    }
}