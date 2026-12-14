import 'reflect-metadata';
import { ReviewsAdminController } from './reviews.controller';

// Hiding or permanently deleting a customer's review is a catalogue-moderation action:
// owner and catalog_editor only (support / fulfilment staff must not be able to do it).
describe('ReviewsAdminController access', () => {
  it('is limited to owner and catalog_editor', () => {
    expect(Reflect.getMetadata('roles', ReviewsAdminController)).toEqual(['owner', 'catalog_editor']);
  });

  it.each(['hide', 'delete'] as const)('%s only accepts a UUID id (bad ids are a 400, not a 500)', (name) => {
    const types = Reflect.getMetadata('__routeArguments__', ReviewsAdminController, name);
    const pipes = Object.values(types as Record<string, { pipes: unknown[] }>).flatMap((a) => a.pipes);
    expect(pipes.some((p) => (p as { name?: string }).name === 'ParseUUIDPipe')).toBe(true);
  });
});
