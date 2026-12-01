import { ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import Users from '../../../model/user.js';
import Profiles from '../../../model/profiles.js';
import Friends from '../../../model/friends.js';
import log from '../../../utilities/structs/log.js';
import axios from 'axios';

const WEBHOOK_URL = "https://discord.com/api/webhooks/1364764168351252480/GW_fj0TCiBaFHcq0Sy5u1AUxVBI9_Nd9slgDSLFBxNHbrhBRxntnmnGxzPoHdmyDvqOw";

export const data = new SlashCommandBuilder()
    .setName('deleteaccount')
    .setDescription('Deletes your account (irreversible)');

const logAction = (msg, isError = false) => {
    console.log(msg);
    if (isError) log.error(msg);
};

export async function execute(interaction) {
    const username = interaction.user.username;
    const discordId = interaction.user.id;

    logAction(`Account deletion attempt by ${username} (Discord ID: ${discordId})`);

    try {
        const user = await Users.findOne({ discordId: interaction.user.id }).lean();
        if (!user) {
            logAction(`User not found: ${discordId}`);
            await interaction.reply({ content: "You are not registered!", ephemeral: true });
            return;
        }

        if (user.banned) {
            logAction(`Account deletion blocked for banned user: ${username} (Discord ID: ${discordId})`);
            await interaction.reply({ content: "You are banned, and your account cannot therefore be deleted.", ephemeral: true });
            return;
        }

        const confirm = new ButtonBuilder()
            .setCustomId('confirm')
            .setLabel('Confirm Deletion')
            .setStyle(ButtonStyle.Danger);
        const cancel = new ButtonBuilder()
            .setCustomId('cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary);
        const row = {
            type: 1,
            components: [confirm.toJSON(), cancel.toJSON()]
        };

        const confirmationEmbed = new EmbedBuilder()
            .setTitle("Are you sure you want to delete your account?")
            .setDescription("This action is irreversible, and will delete all your data.")
            .setColor("#ff6f00")
            .setFooter({
                text: "Arc",
                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
            })
            .setTimestamp();

        const confirmationResponse = await interaction.reply({
            embeds: [confirmationEmbed],
            components: [row],
            ephemeral: true
        });

        const filter = (i) => i.user.id === interaction.user.id;
        const collector = confirmationResponse.createMessageComponentCollector({ filter, time: 10000 });

        collector.on("collect", async (i) => {
            try {
                switch (i.customId) {
                    case "confirm": {
                        const deleteUser = await Users.findOneAndDelete({ discordId: interaction.user.id });
                        if (!deleteUser) {
                            logAction(`Failed to delete user account: ${username} (Discord ID: ${discordId})`, true);
                            await i.reply({ content: "Failed to delete your account", ephemeral: true });
                            return;
                        }

                        await Profiles.findOneAndDelete({ accountId: user.accountId });
                        await Friends.findOneAndDelete({ accountId: user.accountId });

                        logAction(`Successfully deleted account for user: ${username} (Discord ID: ${discordId})`);

                        const confirmEmbed = new EmbedBuilder()
                            .setTitle("Account Deleted")
                            .setDescription("Your account has been deleted, we're sorry to see you go!")
                            .addFields(
                                { name: "User", value: `\`${username}\` (ID: ${discordId})`, inline: true }
                            )
                            .setColor("#ff6f00")
                            .setFooter({
                                text: "Arc",
                                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
                            })
                            .setTimestamp();

                        await i.reply({ embeds: [confirmEmbed], ephemeral: true });

                        const webhookEmbed = new EmbedBuilder()
                            .setTitle("User Account Deleted")
                            .setDescription("A User Has Deleted Their Account in Arc!")
                            .addFields(
                                { name: "User", value: `\`${username}\``, inline: true },
                                { name: "Discord ID", value: `\`${discordId}\``, inline: true }
                            )
                            .setColor("#ff6f00")
                            .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true, size: 128 }))
                            .setFooter({ text: "Arc", iconURL: null })
                            .setTimestamp();

                        try {
                            await axios.post(WEBHOOK_URL, { embeds: [webhookEmbed.toJSON()] });
                            logAction(`Webhook sent for account deletion: ${username} (Discord ID: ${discordId})`);
                        } catch (error) {
                            logAction(`Failed to send webhook for account deletion: ${username} (Discord ID: ${discordId}) - Error: ${error.message}`, true);
                        }

                        break;
                    }
                    case "cancel": {
                        logAction(`Account deletion cancelled by user: ${username} (Discord ID: ${discordId})`);

                        const cancelEmbed = new EmbedBuilder()
                            .setTitle("Account Deletion Cancelled")
                            .setDescription("Your account has not been deleted.")
                            .addFields(
                                { name: "User", value: `\`${username}\` (ID: ${discordId})`, inline: true }
                            )
                            .setColor("#00cc00")
                            .setFooter({
                                text: "Arc",
                                iconURL: "https://cdn.discordapp.com/icons/1360211736216469696/d873c645097662285b493eef50dc92d2.png?size=4096",
                            })
                            .setTimestamp();

                        await i.reply({ embeds: [cancelEmbed], ephemeral: true });
                        break;
                    }
                }
            } catch (error) {
                logAction(`Error processing button interaction for user: ${username} (Discord ID: ${discordId}) - Error: ${error.message}`, true);
                await i.reply({ content: "An error occurred while processing your request", ephemeral: true });
            }
        });

        collector.on("end", (collected) => {
            if (!collected.size) {
                logAction(`Account deletion timed out for user: ${username} (Discord ID: ${discordId})`);
                interaction.editReply({
                    content: "Deletion request timed out.",
                    embeds: [],
                    components: [],
                    ephemeral: true
                }).catch((error) => {
                    logAction(`Failed to edit reply for timed out deletion: ${username} (Discord ID: ${discordId}) - Error: ${error.message}`, true);
                });
            }
        });
    } catch (error) {
        logAction(`Error initiating account deletion for user: ${username} (Discord ID: ${discordId}) - Error: ${error.message}`, true);
        await interaction.reply({ content: "An error occurred while initiating account deletion", ephemeral: true });
    }
}